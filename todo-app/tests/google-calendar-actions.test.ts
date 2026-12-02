import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFakeSupabase,
  installFetch,
  jsonResponse,
  linkedConnection,
} from "./helpers/fake-supabase";

const h = vi.hoisted(() => ({
  client: null as unknown,
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => h.client),
}));
vi.mock("next/cache", () => ({ revalidatePath: h.revalidatePath }));

import {
  addTodo,
  deleteTodo,
  disconnectGoogleCalendar,
  syncGoogleCalendarNow,
  updateTodoDetails,
  updateTodoTitle,
} from "@/app/actions";

const ID = "3f2b8c1e-9a4d-4c55-8e0a-1b2c3d4e5f60";
const DUE = "2026-11-25T09:00:00.000Z";

function formWith(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) formData.set(key, value);
  return formData;
}

function todoRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    user_id: "user-1",
    title: "Họp",
    content: "",
    is_done: false,
    due_at: DUE,
    google_event_id: "evt-1",
    google_event_link: null,
    repeat_rule: null,
    reminder_minutes: null,
    ...overrides,
  };
}

let setup: ReturnType<typeof createFakeSupabase>;

function use(init: Parameters<typeof createFakeSupabase>[0]) {
  setup = createFakeSupabase(init);
  h.client = setup.client;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("GOOGLE_CLIENT_ID", "client-123");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "client-secret-456");
  vi.spyOn(globalThis, "setTimeout").mockImplementation(((fn: () => void) => {
    fn();
    return 0;
  }) as never);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("disconnectGoogleCalendar (server action tắt toggle)", () => {
  it("thành công: toggle về tắt, xoá token, làm mới trang", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(200, {})).mock);

    const result = await disconnectGoogleCalendar();

    expect(result).toEqual({ ok: true });
    expect(setup.state.connection).toMatchObject({
      enabled: false,
      access_token: null,
      refresh_token: null,
    });
    expect(h.revalidatePath).toHaveBeenCalledWith("/");
    expect(setup.state.todos[0]).toEqual(todoRow());
  });

  it("chưa đăng nhập: không đụng DB", async () => {
    use({ connection: linkedConnection() });
    h.client = {
      ...setup.client,
      auth: { getUser: async () => ({ data: { user: null } }) },
    };

    const result = await disconnectGoogleCalendar();

    expect(result.ok).toBe(false);
    expect(setup.state.writes).toHaveLength(0);
  });

  it("lỗi DB: báo lỗi chung, không lộ chi tiết, không làm mới trang", async () => {
    use({ connection: linkedConnection() });
    setup.state.failures.add("google_calendar_connections.update");
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(200, {})).mock);

    const result = await disconnectGoogleCalendar();

    expect(result).toMatchObject({ ok: false });
    expect(JSON.stringify(result)).not.toContain("boom-secret");
    expect(h.revalidatePath).not.toHaveBeenCalled();
    expect(setup.state.connection?.enabled).toBe(true);
  });

  it("sau khi tắt, 'Đồng bộ ngay' không gửi request tới Google", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "x" }));
    vi.stubGlobal("fetch", mock);

    await disconnectGoogleCalendar();
    const before = calls.length;
    const result = await syncGoogleCalendarNow();

    expect(result).toEqual({ ok: true, syncedCount: 0, mode: undefined });
    expect(calls).toHaveLength(before);
  });
});

describe("syncGoogleCalendarNow", () => {
  it("quyền bị thu hồi: trả thông báo cần liên kết lại và làm mới trang", async () => {
    use({
      connection: linkedConnection({ expires_at: new Date(Date.now() - 1000).toISOString() }),
      todos: [todoRow({ google_event_id: null })],
    });
    vi.stubGlobal(
      "fetch",
      installFetch(() => jsonResponse(400, { error: "invalid_grant" })).mock,
    );

    const result = await syncGoogleCalendarNow();

    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("liên kết lại") });
    expect(h.revalidatePath).toHaveBeenCalledWith("/");
    expect(setup.state.connection).toMatchObject({ enabled: false, needs_reauth: true });
  });
});

describe("nhắc nhở theo từng Todo trong addTodo", () => {
  const initial = { successCount: 0 };

  it("chọn nhắc nhở: lưu reminder_minutes và đồng bộ sự kiện với override tương ứng", async () => {
    use({ connection: linkedConnection() });
    const insert = vi.fn(() => ({
      select: async () => ({ data: [{ id: ID }], error: null }),
    }));
    h.client = {
      auth: setup.client.auth,
      from: (table: string) =>
        table === "todos"
          ? { insert, ...setup.client.from(table) }
          : setup.client.from(table),
    };
    setup.state.todos.push(todoRow({ google_event_id: null, reminder_minutes: 30 }));
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "evt-new" }));
    vi.stubGlobal("fetch", mock);

    const result = await addTodo(
      initial,
      formWith({ title: "Họp", due_at: DUE, reminder_minutes: "30" }),
    );

    expect(result.error).toBeUndefined();
    expect(insert).toHaveBeenCalledWith({
      title: "Họp",
      due_at: DUE,
      reminder_minutes: 30,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toMatchObject({
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 30 }] },
    });
  });

  it("mặc định tắt: không ghi reminder_minutes (thêm Todo cũ vẫn dùng insert tối giản)", async () => {
    const insert = vi.fn(async () => ({ error: null }));
    h.client = {
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from: () => ({ insert }),
    };

    await addTodo(initial, formWith({ title: "Mua sữa", reminder_minutes: "" }));

    expect(insert).toHaveBeenCalledWith({ title: "Mua sữa" });
  });

  it.each(["7", "abc", "-1", "99999"])(
    "giá trị nhắc nhở không hợp lệ (%s): từ chối, không insert",
    async (value) => {
      const insert = vi.fn(async () => ({ error: null }));
      h.client = {
        auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
        from: () => ({ insert }),
      };

      const result = await addTodo(initial, formWith({ title: "A", reminder_minutes: value }));

      expect(result.error).toBe("Cài đặt nhắc nhở không hợp lệ.");
      expect(insert).not.toHaveBeenCalled();
    },
  );
});

describe("updateTodoDetails", () => {
  it("đổi nhắc nhở: lưu giá trị mới, PATCH sự kiện với override mới", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "evt-1" }));
    vi.stubGlobal("fetch", mock);

    const result = await updateTodoDetails(
      formWith({ id: ID, title: "Họp", due_at: DUE, reminder_minutes: "1440" }),
    );

    expect(result).toEqual({ ok: true });
    expect(setup.state.todos[0].reminder_minutes).toBe(1440);
    expect(calls[0].method).toBe("PATCH");
    expect(calls[0].body).toMatchObject({
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 1440 }] },
    });
  });

  it("chuyển nhắc nhở về Tắt: lưu null và gửi overrides rỗng (không để Google tự thêm mặc định)", async () => {
    use({
      connection: linkedConnection(),
      todos: [todoRow({ reminder_minutes: 10 })],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "evt-1" }));
    vi.stubGlobal("fetch", mock);

    await updateTodoDetails(
      formWith({ id: ID, title: "Họp", due_at: DUE, reminder_minutes: "" }),
    );

    expect(setup.state.todos[0].reminder_minutes).toBeNull();
    expect(calls[0].body).toMatchObject({ reminders: { useDefault: false, overrides: [] } });
  });

  it("không gửi trường nhắc nhở: giữ nguyên giá trị đang lưu, kể cả giá trị ngoài danh sách", async () => {
    use({
      connection: linkedConnection(),
      todos: [todoRow({ reminder_minutes: 50000 })],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "evt-1" }));
    vi.stubGlobal("fetch", mock);

    await updateTodoDetails(formWith({ id: ID, title: "Họp", due_at: DUE }));

    const todoWrite = setup.state.writes.find((w) => w.table === "todos" && w.op === "update");
    expect(todoWrite?.values).not.toHaveProperty("reminder_minutes");
    expect(setup.state.todos[0].reminder_minutes).toBe(50000);
    // Giá trị không ánh xạ được: gửi sự kiện không nhắc nhở, Todo giữ nguyên.
    expect(calls[0].body).toMatchObject({ reminders: { useDefault: false, overrides: [] } });
  });

  it("giá trị nhắc nhở không hợp lệ: từ chối, không ghi gì", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });

    const result = await updateTodoDetails(
      formWith({ id: ID, title: "Họp", due_at: DUE, reminder_minutes: "13" }),
    );

    expect(result).toEqual({ ok: false, error: "Cài đặt nhắc nhở không hợp lệ." });
    expect(setup.state.writes).toHaveLength(0);
  });

  it("bỏ due_at: xoá sự kiện trên Google và gỡ liên kết sự kiện khỏi Todo", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    const { calls, mock } = installFetch(() => jsonResponse(204));
    vi.stubGlobal("fetch", mock);

    const result = await updateTodoDetails(formWith({ id: ID, title: "Họp", due_at: "" }));

    expect(result).toEqual({ ok: true });
    expect(calls.map((c) => c.method)).toEqual(["DELETE"]);
    expect(setup.state.todos[0]).toMatchObject({ due_at: null, google_event_id: null });
  });

  it("Google lỗi khi đồng bộ: Todo vẫn được lưu, trả cảnh báo thay vì lỗi", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(503, {})).mock);

    const result = await updateTodoDetails(
      formWith({ id: ID, title: "Họp mới", due_at: DUE }),
    );

    expect(result).toMatchObject({ ok: true, warning: expect.stringContaining("Google") });
    expect(setup.state.todos[0].title).toBe("Họp mới");
    expect(h.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("chưa liên kết Google: lưu bình thường, không gửi request nào", async () => {
    use({ connection: null, todos: [todoRow({ google_event_id: null })] });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "x" }));
    vi.stubGlobal("fetch", mock);

    const result = await updateTodoDetails(
      formWith({ id: ID, title: "Họp", due_at: DUE, reminder_minutes: "5" }),
    );

    expect(result).toEqual({ ok: true });
    expect(calls).toHaveLength(0);
    expect(setup.state.todos[0].reminder_minutes).toBe(5);
  });
});

describe("đồng bộ khi sửa tiêu đề và xoá Todo", () => {
  it("sửa tiêu đề: cập nhật sự kiện đã đồng bộ", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "evt-1" }));
    vi.stubGlobal("fetch", mock);

    const result = await updateTodoTitle(formWith({ id: ID, title: "Tên mới" }));

    expect(result).toEqual({ ok: true });
    expect(calls[0]).toMatchObject({ method: "PATCH" });
    expect(calls[0].body).toMatchObject({ summary: "Tên mới" });
  });

  it("Google lỗi khi sửa tiêu đề: vẫn lưu tiêu đề, không báo lỗi sửa", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(500, {})).mock);

    const result = await updateTodoTitle(formWith({ id: ID, title: "Tên mới" }));

    expect(result).toEqual({ ok: true });
    expect(setup.state.todos[0].title).toBe("Tên mới");
  });

  it("xoá Todo đã đồng bộ: xoá luôn sự kiện trên Google", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    const { calls, mock } = installFetch(() => jsonResponse(204));
    vi.stubGlobal("fetch", mock);

    const result = await deleteTodo(formWith({ id: ID }));

    expect(result).toEqual({ ok: true });
    expect(setup.state.todos).toHaveLength(0);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ method: "DELETE" });
    expect(calls[0].url.endsWith("/events/evt-1")).toBe(true);
  });

  it("xoá Todo khi Google lỗi: Todo vẫn bị xoá, thao tác không thất bại", async () => {
    use({ connection: linkedConnection(), todos: [todoRow()] });
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(500, {})).mock);

    const result = await deleteTodo(formWith({ id: ID }));

    expect(result).toEqual({ ok: true });
    expect(setup.state.todos).toHaveLength(0);
  });

  it("xoá Todo khi chưa liên kết: không gửi request nào", async () => {
    use({ connection: null, todos: [todoRow()] });
    const { calls, mock } = installFetch(() => jsonResponse(204));
    vi.stubGlobal("fetch", mock);

    await deleteTodo(formWith({ id: ID }));

    expect(calls).toHaveLength(0);
  });
});
