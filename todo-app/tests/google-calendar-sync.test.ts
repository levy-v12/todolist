import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  disconnectGoogleCalendarForUser,
  isGoogleLinked,
  removeTodoFromGoogleCalendarIfLinked,
  syncTodosWithGoogleCalendar,
} from "@/lib/google-calendar";
import {
  createFakeSupabase,
  installFetch,
  jsonResponse,
  linkedConnection,
} from "./helpers/fake-supabase";

const ID_1 = "11111111-1111-4111-8111-111111111111";
const ID_2 = "22222222-2222-4222-8222-222222222222";
const EVENT_1 = "11111111111141118111111111111111";

function todo(overrides: Record<string, unknown> = {}) {
  return {
    id: ID_1,
    user_id: "user-1",
    title: "Gặp khách hàng",
    content: "<p>Mang hợp đồng</p>",
    is_done: false,
    due_at: "2026-11-25T09:00:00.000Z",
    google_event_id: null,
    google_event_link: null,
    repeat_rule: null,
    reminder_minutes: null,
    ...overrides,
  };
}

function sync(client: unknown, todoId?: string) {
  return syncTodosWithGoogleCalendar(client as never, "user-1", todoId);
}

beforeEach(() => {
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

describe("trạng thái liên kết", () => {
  it("chỉ kết nối OAuth đang bật mới là đã liên kết; dòng demo cũ là chưa liên kết", () => {
    expect(isGoogleLinked({ enabled: true, mode: "oauth" })).toBe(true);
    expect(isGoogleLinked({ enabled: false, mode: "oauth" })).toBe(false);
    expect(isGoogleLinked({ enabled: true, mode: "demo" })).toBe(false);
    expect(isGoogleLinked(null)).toBe(false);
  });
});

describe("syncTodosWithGoogleCalendar: điều kiện đồng bộ", () => {
  it.each([
    ["chưa có dòng kết nối", null],
    ["đã tắt", linkedConnection({ enabled: false })],
    ["dòng demo cũ", linkedConnection({ mode: "demo", access_token: null, refresh_token: null })],
  ])("%s: không gửi request nào tới Google và không sửa Todo", async (_n, connection) => {
    const { client, state } = createFakeSupabase({ connection, todos: [todo()] });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "x" }));
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result).toEqual({ ok: true, syncedCount: 0 });
    expect(calls).toHaveLength(0);
    expect(state.writes).toHaveLength(0);
  });

  it("đồng bộ cả Todo cũ lẫn mới có due_at; Todo không có due_at không tạo sự kiện", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo(), todo({ id: ID_2, title: "Việc khác" }), todo({ id: "3", due_at: null })],
    });
    const { calls, mock } = installFetch((_c, i) => jsonResponse(200, { id: `evt${i}` }));
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result).toMatchObject({ ok: true, syncedCount: 2 });
    expect(calls).toHaveLength(2);
    expect(calls.map((c) => c.body)).toEqual([
      expect.objectContaining({ summary: "Gặp khách hàng" }),
      expect.objectContaining({ summary: "Việc khác" }),
    ]);
    expect(state.todos[2].google_event_id).toBeNull();
  });

  it("due_at không hợp lệ: bỏ qua, không tạo sự kiện sai lệch", async () => {
    const { client } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo({ due_at: "không phải ngày" })],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "x" }));
    vi.stubGlobal("fetch", mock);

    expect(await sync(client)).toMatchObject({ ok: true, syncedCount: 0 });
    expect(calls).toHaveLength(0);
  });

  it("chỉ ghi google_event_id và google_event_link; không đụng tới dữ liệu gốc của Todo", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo({ is_done: true })],
    });
    vi.stubGlobal(
      "fetch",
      installFetch(() => jsonResponse(200, { id: "evt-1", htmlLink: "https://cal/1" })).mock,
    );
    const before = { ...state.todos[0] };

    await sync(client);

    const todoWrites = state.writes.filter((w) => w.table === "todos");
    expect(todoWrites).toHaveLength(1);
    expect(Object.keys(todoWrites[0].values ?? {}).sort()).toEqual([
      "google_event_id",
      "google_event_link",
    ]);
    expect(state.todos[0]).toEqual({
      ...before,
      google_event_id: "evt-1",
      google_event_link: "https://cal/1",
    });
    expect(state.todos[0].is_done).toBe(true);
  });

  it("truyền nội dung, nhắc nhở và quy tắc lặp của từng Todo sang sự kiện của chính nó", async () => {
    const { client } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [
        todo({ reminder_minutes: 10 }),
        todo({ id: ID_2, title: "B", content: "", reminder_minutes: null }),
      ],
    });
    const { calls, mock } = installFetch((_c, i) => jsonResponse(200, { id: `e${i}` }));
    vi.stubGlobal("fetch", mock);

    await sync(client);

    expect(calls[0].body).toMatchObject({
      description: "Mang hợp đồng",
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 10 }] },
    });
    expect(calls[1].body).toMatchObject({
      description: "",
      reminders: { useDefault: false, overrides: [] },
    });
  });

  it("chỉ đồng bộ Todo được chỉ định khi truyền specificTodoId", async () => {
    const { client } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo(), todo({ id: ID_2 })],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "e" }));
    vi.stubGlobal("fetch", mock);

    await sync(client, ID_2);

    expect(calls).toHaveLength(1);
    expect(calls[0].body).toMatchObject({ id: ID_2.replace(/-/g, "") });
  });
});

describe("đồng bộ lặp không tạo sự kiện trùng", () => {
  it("lần 2 PATCH đúng sự kiện đã lưu, không POST thêm", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo()],
    });
    const { calls, mock } = installFetch(() =>
      jsonResponse(200, { id: EVENT_1, htmlLink: "https://cal/1" }),
    );
    vi.stubGlobal("fetch", mock);

    await sync(client);
    await sync(client);
    await sync(client);

    expect(calls.map((c) => c.method)).toEqual(["POST", "PATCH", "PATCH"]);
    expect(calls[1].url.endsWith(`/events/${EVENT_1}`)).toBe(true);
    expect(state.todos[0].google_event_id).toBe(EVENT_1);
    // Lần 2, 3 id và link không đổi nên không ghi lại Todo.
    expect(state.writes.filter((w) => w.table === "todos")).toHaveLength(1);
  });

  it("sự kiện đã bị xoá trên Google (404): tạo lại và cập nhật id mới, chỉ một sự kiện", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo({ google_event_id: "evt-old" })],
    });
    const { calls, mock } = installFetch((c) =>
      c.method === "PATCH" ? jsonResponse(404, {}) : jsonResponse(200, { id: EVENT_1 }),
    );
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result).toMatchObject({ ok: true, syncedCount: 1 });
    expect(calls.map((c) => c.method)).toEqual(["PATCH", "POST"]);
    expect(state.todos[0].google_event_id).toBe(EVENT_1);
  });

  it("lần trước tạo sự kiện nhưng chưa lưu được id: lần sau gặp 409 và PATCH, không trùng", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo()],
    });
    state.failures.add("todos.update");
    const first = installFetch(() => jsonResponse(200, { id: EVENT_1 }));
    vi.stubGlobal("fetch", first.mock);
    const r1 = await sync(client);
    expect(r1.ok).toBe(false);
    expect(state.todos[0].google_event_id).toBeNull();

    state.failures.clear();
    const second = installFetch((c) =>
      c.method === "POST" ? jsonResponse(409, {}) : jsonResponse(200, { id: EVENT_1 }),
    );
    vi.stubGlobal("fetch", second.mock);
    const r2 = await sync(client);

    expect(r2).toMatchObject({ ok: true, syncedCount: 1 });
    expect(second.calls.map((c) => c.method)).toEqual(["POST", "PATCH"]);
    expect(state.todos[0].google_event_id).toBe(EVENT_1);
  });
});

describe("refresh token", () => {
  const expired = () =>
    linkedConnection({ expires_at: new Date(Date.now() - 1000).toISOString() });

  it("access token hết hạn + refresh thành công: lưu token mới ở server rồi đồng bộ", async () => {
    const { client, state } = createFakeSupabase({
      connection: expired(),
      todos: [todo()],
    });
    const { calls, mock } = installFetch((c) =>
      c.url.includes("oauth2.googleapis.com/token")
        ? jsonResponse(200, { access_token: "new-access", expires_in: 3600 })
        : jsonResponse(200, { id: EVENT_1 }),
    );
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result).toMatchObject({ ok: true, syncedCount: 1 });
    expect(calls[0].url).toContain("oauth2.googleapis.com/token");
    expect(String(calls[0].body)).toContain("grant_type=refresh_token");
    expect(String(calls[0].body)).toContain("refresh_token=refresh-SECRET-1");
    expect(calls[1].headers.Authorization).toBe("Bearer new-access");
    expect(state.connection?.access_token).toBe("new-access");
    expect(state.connection?.enabled).toBe(true);
    expect(Date.parse(String(state.connection?.expires_at))).toBeGreaterThan(Date.now());
  });

  it("token còn hạn: không gọi refresh", async () => {
    const { client } = createFakeSupabase({ connection: linkedConnection(), todos: [todo()] });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: EVENT_1 }));
    vi.stubGlobal("fetch", mock);
    await sync(client);
    expect(calls.some((c) => c.url.includes("/token"))).toBe(false);
  });

  it("invalid_grant (bị thu hồi): chuyển về chưa liên kết, xoá token, yêu cầu liên kết lại, không gọi Calendar", async () => {
    const { client, state } = createFakeSupabase({
      connection: expired(),
      todos: [todo()],
    });
    const { calls, mock } = installFetch(() =>
      jsonResponse(400, { error: "invalid_grant", error_description: "Token revoked" }),
    );
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result.ok).toBe(false);
    expect(result.needsReauth).toBe(true);
    expect(result.error).toMatch(/liên kết lại/);
    expect(calls).toHaveLength(1);
    expect(state.connection).toMatchObject({
      enabled: false,
      access_token: null,
      refresh_token: null,
      expires_at: null,
      needs_reauth: true,
    });
    // Todo không bị đụng tới.
    expect(state.writes.filter((w) => w.table === "todos")).toHaveLength(0);
    // Lần sau không gửi request nào nữa.
    const again = await sync(client);
    expect(again).toEqual({ ok: true, syncedCount: 0 });
    expect(calls).toHaveLength(1);
  });

  it("hết hạn và không có refresh token: chuyển về chưa liên kết", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection({
        expires_at: new Date(Date.now() - 1000).toISOString(),
        refresh_token: null,
      }),
      todos: [todo()],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, {}));
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result).toMatchObject({ ok: false, needsReauth: true });
    expect(calls).toHaveLength(0);
    expect(state.connection).toMatchObject({ enabled: false, needs_reauth: true });
  });

  it("refresh gặp lỗi tạm thời (503 kéo dài): báo lỗi, KHÔNG ngắt liên kết", async () => {
    const { client, state } = createFakeSupabase({
      connection: expired(),
      todos: [todo()],
    });
    const { calls, mock } = installFetch(() => jsonResponse(503, {}));
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result.ok).toBe(false);
    expect(result.needsReauth).toBeUndefined();
    expect(calls).toHaveLength(3);
    expect(state.connection).toMatchObject({
      enabled: true,
      refresh_token: "refresh-SECRET-1",
    });
  });

  it("thiếu GOOGLE_CLIENT_ID/SECRET khi refresh: báo lỗi cấu hình, không ngắt liên kết", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    const { client, state } = createFakeSupabase({
      connection: expired(),
      todos: [todo()],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, {}));
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("cấu hình") });
    expect(calls).toHaveLength(0);
    expect(state.connection?.enabled).toBe(true);
  });

  it("Calendar trả 401: làm mới token đúng một lần rồi thử lại thành công", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo()],
    });
    let calendarCalls = 0;
    const { calls, mock } = installFetch((c) => {
      if (c.url.includes("/token")) {
        return jsonResponse(200, { access_token: "fresh", expires_in: 3600 });
      }
      calendarCalls += 1;
      return calendarCalls === 1
        ? jsonResponse(401, {})
        : jsonResponse(200, { id: EVENT_1 });
    });
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result).toMatchObject({ ok: true, syncedCount: 1 });
    expect(calls.map((c) => c.url.includes("/token"))).toEqual([false, true, false]);
    expect(state.connection?.access_token).toBe("fresh");
  });
});

describe("refresh token: tranh chấp với ngắt liên kết", () => {
  it("ngắt liên kết giữa lúc làm mới: không ghi token vào dòng đã tắt, dừng đồng bộ, không gọi Calendar", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection({
        expires_at: new Date(Date.now() - 1000).toISOString(),
      }),
      todos: [todo(), todo({ id: ID_2 })],
    });
    const { calls, mock } = installFetch((c) => {
      if (c.url.includes("oauth2.googleapis.com/token")) {
        // Người dùng ngắt liên kết đúng lúc Google đang trả token mới.
        state.connection = {
          ...state.connection,
          enabled: false,
          google_email: null,
          access_token: null,
          refresh_token: null,
          expires_at: null,
        };
        return jsonResponse(200, { access_token: "late-access", expires_in: 3600 });
      }
      return jsonResponse(200, { id: EVENT_1 });
    });
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result.ok).toBe(false);
    expect(result.needsReauth).toBeUndefined();
    expect(result.syncedCount).toBe(0);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain("oauth2.googleapis.com/token");
    expect(state.connection).toMatchObject({
      enabled: false,
      access_token: null,
      refresh_token: null,
      expires_at: null,
    });
    expect(JSON.stringify(state.connection)).not.toContain("late-access");
    expect(state.writes.filter((w) => w.table === "todos")).toHaveLength(0);
  });

  it("lệnh ghi token sau refresh có điều kiện enabled=true", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection({
        expires_at: new Date(Date.now() - 1000).toISOString(),
      }),
      todos: [todo()],
    });
    vi.stubGlobal(
      "fetch",
      installFetch((c) =>
        c.url.includes("/token")
          ? jsonResponse(200, { access_token: "new-access", expires_in: 3600 })
          : jsonResponse(200, { id: EVENT_1 }),
      ).mock,
    );

    await sync(client);

    const tokenWrite = state.writes.find(
      (w) => w.table === "google_calendar_connections" && w.values?.access_token === "new-access",
    );
    expect(tokenWrite?.filters).toContainEqual(["enabled", true]);
  });
});

describe("lỗi API khi đồng bộ", () => {
  it("Google lỗi 500 kéo dài: dừng lượt đồng bộ, Todo giữ nguyên, thông báo không lộ token", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo(), todo({ id: ID_2 })],
    });
    const before = JSON.stringify(state.todos);
    const { calls, mock } = installFetch(() =>
      jsonResponse(500, { error: { message: "internal access-SECRET-1" } }),
    );
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(3); // dừng sau lượt thử đầu tiên, không đi tiếp Todo thứ hai
    expect(JSON.stringify(state.todos)).toBe(before);
    expect(state.connection?.enabled).toBe(true);
    const text = `${result.error} ${(console.error as ReturnType<typeof vi.fn>).mock.calls.flat().join(" ")}`;
    expect(text).not.toContain("SECRET");
  });

  it("429 kéo dài: báo giới hạn request, Todo không đổi", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo()],
    });
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(429, {})).mock);

    const result = await sync(client);

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/giới hạn/);
    expect(state.todos[0].google_event_id).toBeNull();
  });

  it("timeout: báo lỗi, Todo không đổi", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo()],
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("timed out", "TimeoutError");
      }),
    );

    const result = await sync(client);

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/chậm/);
    expect(state.todos[0]).toEqual(todo());
  });

  it("một sự kiện bị Google từ chối (400): các Todo khác vẫn được đồng bộ", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo(), todo({ id: ID_2, title: "Tốt" })],
    });
    vi.stubGlobal(
      "fetch",
      installFetch((c) =>
        (c.body as { summary: string }).summary === "Gặp khách hàng"
          ? jsonResponse(400, {})
          : jsonResponse(200, { id: "ok-evt" }),
      ).mock,
    );

    const result = await sync(client);

    expect(result).toMatchObject({ ok: false, syncedCount: 1, failedCount: 1 });
    expect(state.todos[1].google_event_id).toBe("ok-evt");
    expect(state.todos[0].google_event_id).toBeNull();
  });

  it("không tải được danh sách Todo: báo lỗi, không gọi Google", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo()],
    });
    state.failures.add("todos.select");
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "x" }));
    vi.stubGlobal("fetch", mock);

    const result = await sync(client);

    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });
});

describe("removeTodoFromGoogleCalendarIfLinked", () => {
  it("đã liên kết: DELETE sự kiện", async () => {
    const { client } = createFakeSupabase({ connection: linkedConnection() });
    const { calls, mock } = installFetch(() => jsonResponse(204));
    vi.stubGlobal("fetch", mock);

    const result = await removeTodoFromGoogleCalendarIfLinked(client as never, "user-1", "evt-1");

    expect(result).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ method: "DELETE" });
  });

  it.each([
    ["chưa liên kết", linkedConnection({ enabled: false })],
    ["dòng demo cũ", linkedConnection({ mode: "demo" })],
    ["không có dòng", null],
  ])("%s: không gửi request", async (_n, connection) => {
    const { client } = createFakeSupabase({ connection });
    const { calls, mock } = installFetch(() => jsonResponse(204));
    vi.stubGlobal("fetch", mock);

    const result = await removeTodoFromGoogleCalendarIfLinked(client as never, "user-1", "evt-1");

    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(0);
  });

  it("Google lỗi: không ném, trả ok=false kèm thông báo an toàn", async () => {
    const { client } = createFakeSupabase({ connection: linkedConnection() });
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(500, {})).mock);

    const result = await removeTodoFromGoogleCalendarIfLinked(client as never, "user-1", "evt-1");

    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });
});

describe("disconnectGoogleCalendarForUser (tắt toggle)", () => {
  it("xoá token khỏi DB, đặt chưa liên kết, thu hồi token ở Google, không đụng Todo", async () => {
    const { client, state } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo({ google_event_id: "evt-1" })],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, {}));
    vi.stubGlobal("fetch", mock);
    const todosBefore = JSON.stringify(state.todos);

    const result = await disconnectGoogleCalendarForUser(client as never, "user-1");

    expect(result).toEqual({ ok: true });
    expect(state.connection).toMatchObject({
      enabled: false,
      access_token: null,
      refresh_token: null,
      expires_at: null,
      google_email: null,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://oauth2.googleapis.com/revoke");
    expect(String(calls[0].body)).toContain("token=refresh-SECRET-1");
    // Không xoá sự kiện trên Google, không sửa/xoá Todo.
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    expect(JSON.stringify(state.todos)).toBe(todosBefore);
    expect(state.writes.filter((w) => w.table === "todos")).toHaveLength(0);
  });

  it("thu hồi ở Google thất bại: vẫn ngắt liên kết thành công", async () => {
    const { client, state } = createFakeSupabase({ connection: linkedConnection() });
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("fetch failed");
    }));

    const result = await disconnectGoogleCalendarForUser(client as never, "user-1");

    expect(result).toEqual({ ok: true });
    expect(state.connection?.refresh_token).toBeNull();
  });

  it("không ghi được DB: báo lỗi và KHÔNG thu hồi token (trạng thái vẫn nhất quán)", async () => {
    const { client, state } = createFakeSupabase({ connection: linkedConnection() });
    state.failures.add("google_calendar_connections.update");
    const { calls, mock } = installFetch(() => jsonResponse(200, {}));
    vi.stubGlobal("fetch", mock);

    const result = await disconnectGoogleCalendarForUser(client as never, "user-1");

    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(0);
    expect(JSON.stringify(result)).not.toContain("boom-secret");
  });

  it("sau khi ngắt: đồng bộ không gửi request nào tới Google", async () => {
    const { client } = createFakeSupabase({
      connection: linkedConnection(),
      todos: [todo()],
    });
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: EVENT_1 }));
    vi.stubGlobal("fetch", mock);

    await disconnectGoogleCalendarForUser(client as never, "user-1");
    const callsAfterDisconnect = calls.length;
    const result = await sync(client);

    expect(result).toEqual({ ok: true, syncedCount: 0 });
    expect(calls).toHaveLength(callsAfterDisconnect);
  });
});
