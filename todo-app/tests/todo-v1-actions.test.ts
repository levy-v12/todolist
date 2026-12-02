import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase } from "./helpers/fake-supabase";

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
  setTodoDone,
  setTodoStatus,
  updateTodoDetails,
} from "@/app/actions";

const ID = "3f2b8c1e-9a4d-4c55-8e0a-1b2c3d4e5f60";
const OTHER_ID = "9a8b7c6d-1111-4222-8333-444455556666";
const initial = { successCount: 0 };

function formWith(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) formData.set(key, value);
  return formData;
}

// Client giả cho addTodo: chỉ cần auth + insert.
function useInsertClient(error: unknown = null) {
  const insert = vi.fn();
  const select = vi.fn(async () => ({ data: [{ id: ID }], error }));
  insert.mockImplementation(() => ({
    select,
    then: (resolve: (value: { error: unknown }) => unknown) =>
      Promise.resolve({ error }).then(resolve),
  }));
  h.client = {
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
    from: () => ({ insert }),
  };
  return insert;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("addTodo: trường mới", () => {
  // TC-03 + D1
  it("không gửi trường mới: chỉ chèn tiêu đề, DB dùng mặc định (status todo, priority/category null)", async () => {
    const insert = useInsertClient();
    const result = await addTodo(initial, formWith({ title: "Mua sữa" }));
    expect(result.error).toBeUndefined();
    expect(insert).toHaveBeenCalledWith({ title: "Mua sữa" });
  });

  it("trường rỗng (như form gửi khi chọn 'Không chọn'): vẫn chỉ chèn tiêu đề", async () => {
    const insert = useInsertClient();
    await addTodo(
      initial,
      formWith({ title: "A", status: "", priority: "", category: "", start_at: "" }),
    );
    const payload = insert.mock.calls[0][0];
    expect(payload).toEqual({ title: "A" });
    expect(payload).not.toHaveProperty("priority");
    expect(payload).not.toHaveProperty("category");
  });

  it("AC-02: gửi đủ status/priority/category/start_at thì ghi đúng, is_done khớp status", async () => {
    const insert = useInsertClient();
    await addTodo(
      initial,
      formWith({
        title: "A",
        status: "in_progress",
        priority: "high",
        category: "study",
        start_at: "2026-12-05T01:00:00.000Z",
        due_at: "2026-12-06T01:00:00.000Z",
      }),
    );
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0][0]).toMatchObject({
      title: "A",
      status: "in_progress",
      is_done: false,
      priority: "high",
      category: "study",
      start_at: "2026-12-05T01:00:00.000Z",
    });
  });

  it("status completed ghi is_done = true", async () => {
    const insert = useInsertClient();
    await addTodo(initial, formWith({ title: "A", status: "completed" }));
    expect(insert.mock.calls[0][0]).toMatchObject({
      status: "completed",
      is_done: true,
    });
  });

  // AC-03
  it("start_at sau due_at: báo lỗi, không ghi, giữ tiêu đề", async () => {
    const insert = useInsertClient();
    const result = await addTodo(
      initial,
      formWith({
        title: "A",
        start_at: "2026-12-07T00:00:00.000Z",
        due_at: "2026-12-06T00:00:00.000Z",
      }),
    );
    expect(result.error).toBe("Ngày bắt đầu phải trước hoặc bằng hạn.");
    expect(result.title).toBe("A");
    expect(insert).not.toHaveBeenCalled();
  });

  it("start_at bằng due_at được nhận", async () => {
    const insert = useInsertClient();
    const same = "2026-12-06T00:00:00.000Z";
    const result = await addTodo(
      initial,
      formWith({ title: "A", start_at: same, due_at: same }),
    );
    expect(result.error).toBeUndefined();
    expect(insert).toHaveBeenCalledTimes(1);
  });

  // AC-17 + thông điệp
  it.each([
    [{ priority: "urgent" }, "Mức ưu tiên không hợp lệ."],
    [{ status: "done" }, "Trạng thái không hợp lệ."],
    [{ category: "hobby" }, "Danh mục không hợp lệ."],
    [{ start_at: "abc" }, "Ngày bắt đầu không hợp lệ."],
  ])("giá trị sai %j: báo lỗi, không ghi", async (extra, message) => {
    const insert = useInsertClient();
    const result = await addTodo(initial, formWith({ title: "A", ...extra }));
    expect(result.error).toBe(message);
    expect(insert).not.toHaveBeenCalled();
    expect(h.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateTodoDetails: trường mới", () => {
  function setup(row: Record<string, unknown> = {}) {
    const fake = createFakeSupabase({
      todos: [
        {
          id: ID,
          user_id: "user-1",
          title: "Cũ",
          status: "in_progress",
          is_done: false,
          priority: "high",
          category: "work",
          start_at: "2026-12-01T00:00:00.000Z",
          due_at: null,
          ...row,
        },
      ],
    });
    h.client = fake.client;
    return fake;
  }
  const base = { id: ID, title: "Mới", due_at: "" };

  // TC-04 + FR-03
  it("không gửi bốn trường mới: payload không có cột nào trong số đó, giá trị giữ nguyên", async () => {
    const { state } = setup();
    const result = await updateTodoDetails(formWith(base));
    expect(result).toEqual({ ok: true });
    const values = state.writes[0].values!;
    for (const column of ["status", "is_done", "priority", "category", "start_at"]) {
      expect(values).not.toHaveProperty(column);
    }
    expect(state.todos[0]).toMatchObject({
      status: "in_progress",
      priority: "high",
      category: "work",
      start_at: "2026-12-01T00:00:00.000Z",
      title: "Mới",
    });
  });

  it("không gửi start_at: hạn mới trước start_at đang lưu bị từ chối, không ghi", async () => {
    const { state } = setup({ start_at: "2026-12-05T00:00:00.000Z", due_at: null });
    const result = await updateTodoDetails(
      formWith({ ...base, due_at: "2026-12-03T00:00:00.000Z" }),
    );
    expect(result).toEqual({
      ok: false,
      error: "Ngày bắt đầu phải trước hoặc bằng hạn.",
    });
    expect(state.writes).toHaveLength(0);
    expect(state.todos[0].title).toBe("Cũ");
  });

  it("không gửi start_at: hạn mới sau hoặc bằng start_at đang lưu thì được ghi", async () => {
    const { state } = setup({ start_at: "2026-12-05T00:00:00.000Z", due_at: null });
    const result = await updateTodoDetails(
      formWith({ ...base, due_at: "2026-12-05T00:00:00.000Z" }),
    );
    expect(result.ok).toBe(true);
    expect(state.todos[0].due_at).toBe("2026-12-05T00:00:00.000Z");
  });

  it("đọc start_at hiện có lọc theo id và user_id", async () => {
    const eqCalls: [string, unknown][] = [];
    const selectArgs: string[] = [];
    const read = {
      select: (cols: string) => {
        selectArgs.push(cols);
        return read;
      },
      eq: (c: string, v: unknown) => {
        eqCalls.push([c, v]);
        return read;
      },
      maybeSingle: async () => ({
        data: { google_event_id: null, start_at: "2026-12-05T00:00:00.000Z" },
        error: null,
      }),
    };
    h.client = {
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from: () => ({ select: read.select }),
    };
    const result = await updateTodoDetails(
      formWith({ ...base, due_at: "2026-12-03T00:00:00.000Z" }),
    );
    expect(result.ok).toBe(false);
    expect(selectArgs[0]).toContain("start_at");
    expect(eqCalls).toEqual([
      ["id", ID],
      ["user_id", "user-1"],
    ]);
  });

  it("gửi đủ: ghi các cột, is_done khớp status", async () => {
    const { state } = setup();
    const result = await updateTodoDetails(
      formWith({
        ...base,
        status: "completed",
        priority: "low",
        category: "personal",
        start_at: "2026-12-02T00:00:00.000Z",
      }),
    );
    expect(result).toEqual({ ok: true });
    expect(state.todos[0]).toMatchObject({
      status: "completed",
      is_done: true,
      priority: "low",
      category: "personal",
      start_at: "2026-12-02T00:00:00.000Z",
    });
  });

  it("D1: priority/category/start_at rỗng thì đặt về null; status rỗng thì giữ nguyên", async () => {
    const { state } = setup();
    await updateTodoDetails(
      formWith({ ...base, status: "", priority: "", category: "", start_at: "" }),
    );
    expect(state.todos[0]).toMatchObject({
      priority: null,
      category: null,
      start_at: null,
      status: "in_progress",
    });
    expect(state.writes[0].values).not.toHaveProperty("status");
  });

  it("start_at sau due_at: báo lỗi, không ghi", async () => {
    const { state } = setup();
    const result = await updateTodoDetails(
      formWith({
        ...base,
        start_at: "2026-12-07T00:00:00.000Z",
        due_at: "2026-12-06T00:00:00.000Z",
      }),
    );
    expect(result).toEqual({
      ok: false,
      error: "Ngày bắt đầu phải trước hoặc bằng hạn.",
    });
    expect(state.writes).toHaveLength(0);
  });

  it.each([
    [{ priority: "urgent" }, "Mức ưu tiên không hợp lệ."],
    [{ status: "xong" }, "Trạng thái không hợp lệ."],
    [{ category: "x" }, "Danh mục không hợp lệ."],
    [{ start_at: "abc" }, "Ngày bắt đầu không hợp lệ."],
  ])("giá trị sai %j: báo lỗi, không ghi", async (extra, message) => {
    const { state } = setup();
    const result = await updateTodoDetails(formWith({ ...base, ...extra }));
    expect(result).toEqual({ ok: false, error: message });
    expect(state.writes).toHaveLength(0);
  });
});

describe("setTodoStatus", () => {
  function setup() {
    const fake = createFakeSupabase({
      todos: [{ id: ID, user_id: "user-1", status: "todo", is_done: false }],
    });
    h.client = fake.client;
    return fake;
  }

  // TC-05
  it.each([
    ["completed", true],
    ["in_progress", false],
    ["todo", false],
  ])("status=%s: ghi đúng status và is_done=%s", async (status, isDone) => {
    const { state } = setup();
    const result = await setTodoStatus(formWith({ id: ID, status }));
    expect(result).toEqual({ ok: true });
    expect(state.writes).toHaveLength(1);
    expect(state.writes[0].values).toEqual({ status, is_done: isDone });
    expect(state.todos[0]).toMatchObject({ status, is_done: isDone });
    expect(h.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("BR-08: đổi tự do, completed -> in_progress", async () => {
    const { state } = setup();
    await setTodoStatus(formWith({ id: ID, status: "completed" }));
    await setTodoStatus(formWith({ id: ID, status: "in_progress" }));
    expect(state.todos[0]).toMatchObject({ status: "in_progress", is_done: false });
  });

  it.each(["", "urgent", "COMPLETED"])("status %j: lỗi, không ghi", async (status) => {
    const { state } = setup();
    const result = await setTodoStatus(formWith({ id: ID, status }));
    expect(result).toEqual({ ok: false, error: "Trạng thái không hợp lệ." });
    expect(state.writes).toHaveLength(0);
  });

  it("thiếu trường status: lỗi, không ghi", async () => {
    const { state } = setup();
    const result = await setTodoStatus(formWith({ id: ID }));
    expect(result.ok).toBe(false);
    expect(state.writes).toHaveLength(0);
  });

  it("id không phải UUID: lỗi, không ghi", async () => {
    const { state } = setup();
    const result = await setTodoStatus(formWith({ id: "abc", status: "todo" }));
    expect(result).toEqual({ ok: false, error: "Công việc không hợp lệ." });
    expect(state.writes).toHaveLength(0);
  });

  it("tham số không phải FormData: lỗi", async () => {
    setup();
    const result = await setTodoStatus(undefined as unknown as FormData);
    expect(result).toEqual({ ok: false, error: "Yêu cầu không hợp lệ." });
  });

  // TC-06 / AC-16: RLS khiến việc của người khác không thấy được -> 0 dòng.
  it("id của người khác (RLS trả 0 dòng): báo lỗi chung, việc không đổi", async () => {
    const { state } = setup();
    const result = await setTodoStatus(
      formWith({ id: OTHER_ID, status: "completed" }),
    );
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Không thể hoàn tất thao tác/);
    expect(state.todos[0]).toMatchObject({ status: "todo", is_done: false });
    expect(h.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("lọc thêm theo user_id của người đang đăng nhập", async () => {
    const { state } = setup();
    await setTodoStatus(formWith({ id: ID, status: "completed", user_id: "ke-gian" }));
    expect(state.writes[0].filters).toContainEqual(["user_id", "user-1"]);
    expect(state.writes[0].values).not.toHaveProperty("user_id");
  });

  it("Supabase lỗi: thông báo chung, không lộ chi tiết", async () => {
    const { state } = setup();
    state.failures.add("todos.update");
    const result = await setTodoStatus(formWith({ id: ID, status: "completed" }));
    expect(result).toEqual({
      ok: false,
      error: "Không thể cập nhật công việc. Vui lòng thử lại.",
    });
  });
});

describe("setTodoDone giữ lại và đồng bộ status (BR-07)", () => {
  it("tick ghi status completed, bỏ tick ghi todo", async () => {
    const fake = createFakeSupabase({
      todos: [{ id: ID, user_id: "user-1", status: "in_progress", is_done: false }],
    });
    h.client = fake.client;
    await setTodoDone(formWith({ id: ID, is_done: "true" }));
    expect(fake.state.todos[0]).toMatchObject({ status: "completed", is_done: true });
    await setTodoDone(formWith({ id: ID, is_done: "false" }));
    expect(fake.state.todos[0]).toMatchObject({ status: "todo", is_done: false });
  });
});
