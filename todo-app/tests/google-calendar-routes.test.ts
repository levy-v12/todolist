import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFakeSupabase,
  installFetch,
  jsonResponse,
  linkedConnection,
} from "./helpers/fake-supabase";

const h = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => h.client),
}));

import { GET as callback } from "@/app/api/google-calendar/callback/route";
import { GET as connect } from "@/app/api/google-calendar/connect/route";

const ORIGIN = "http://localhost:3000";
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
const CALENDAR_BODY = {
  access_token: "access-SECRET-new",
  refresh_token: "refresh-SECRET-new",
  expires_in: 3600,
  scope: `${CALENDAR_SCOPE} https://www.googleapis.com/auth/userinfo.email`,
};

function callbackRequest(query: string, cookie = "gcal_oauth_state=state-1") {
  return new NextRequest(`${ORIGIN}/api/google-calendar/callback?${query}`, {
    headers: cookie ? { cookie } : {},
  });
}

function googleHandler(overrides: { token?: () => Response } = {}) {
  return installFetch((call) => {
    if (call.url.includes("/token")) {
      return overrides.token?.() ?? jsonResponse(200, CALENDAR_BODY);
    }
    if (call.url.includes("userinfo")) {
      return jsonResponse(200, { email: "nguoidung@gmail.com" });
    }
    if (call.url.includes("/revoke")) return jsonResponse(200, {});
    return jsonResponse(200, { id: "evt-1", htmlLink: "https://cal/1" });
  });
}

let setup: ReturnType<typeof createFakeSupabase>;

beforeEach(() => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "client-123");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "client-secret-456");
  vi.stubEnv("GOOGLE_REDIRECT_URI", "");
  setup = createFakeSupabase({
    todos: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        title: "Họp",
        content: "",
        due_at: "2026-11-25T09:00:00.000Z",
        google_event_id: null,
        google_event_link: null,
        repeat_rule: null,
        reminder_minutes: null,
      },
    ],
  });
  h.client = setup.client;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/google-calendar/connect: bật toggle -> khởi tạo luồng cấp quyền", () => {
  it("chưa đăng nhập: chuyển tới /login, không khởi tạo OAuth", async () => {
    h.client = {
      ...setup.client,
      auth: { getUser: async () => ({ data: { user: null } }) },
    };
    const response = await connect(new NextRequest(`${ORIGIN}/api/google-calendar/connect`));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/login`);
  });

  it("chuyển hướng sang Google với quyền tối thiểu, offline, state và cookie httpOnly", async () => {
    const response = await connect(new NextRequest(`${ORIGIN}/api/google-calendar/connect`));

    const location = new URL(response.headers.get("location") ?? "");
    expect(location.origin).toBe("https://accounts.google.com");
    expect(location.searchParams.get("scope")?.split(" ")).toEqual([
      CALENDAR_SCOPE,
      "https://www.googleapis.com/auth/userinfo.email",
    ]);
    expect(location.searchParams.get("access_type")).toBe("offline");
    expect(location.searchParams.get("response_type")).toBe("code");
    const state = location.searchParams.get("state");
    expect(state).toBeTruthy();
    const cookie = response.cookies.get("gcal_oauth_state");
    expect(cookie?.value).toBe(state);
    const header = response.headers.get("set-cookie") ?? "";
    expect(header).toMatch(/HttpOnly/i);
    expect(header).toMatch(/SameSite=lax/i);
  });

  it("mỗi lần bật tạo state mới (không dùng lại state cũ)", async () => {
    const a = await connect(new NextRequest(`${ORIGIN}/api/google-calendar/connect`));
    const b = await connect(new NextRequest(`${ORIGIN}/api/google-calendar/connect`));
    expect(a.cookies.get("gcal_oauth_state")?.value).not.toBe(
      b.cookies.get("gcal_oauth_state")?.value,
    );
  });

  it("server chưa cấu hình GOOGLE_CLIENT_ID/SECRET: báo lỗi dễ hiểu, không chuyển hướng, không đặt cookie", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    const response = await connect(new NextRequest(`${ORIGIN}/api/google-calendar/connect`));
    const html = await response.text();

    expect(response.status).toBe(400);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get("gcal_oauth_state")).toBeUndefined();
    expect(html).toContain("Server chưa cấu hình Google OAuth");
    expect(html).toContain("google-calendar-error");
    expect(html).not.toMatch(/xem trước|demo/i);
  });
});

describe("GET /api/google-calendar/callback", () => {
  it("cấp quyền thành công: lưu token ở server, bật liên kết, đồng bộ Todo, trả trang chỉ có email", async () => {
    const { calls, mock } = googleHandler();
    vi.stubGlobal("fetch", mock);

    const response = await callback(callbackRequest("code=auth-code&state=state-1"));
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(setup.state.connection).toMatchObject({
      user_id: "user-1",
      enabled: true,
      mode: "oauth",
      google_email: "nguoidung@gmail.com",
      access_token: "access-SECRET-new",
      refresh_token: "refresh-SECRET-new",
      needs_reauth: false,
    });
    // Đã đồng bộ Todo có due_at.
    expect(calls.some((c) => c.url.includes("/calendars/primary/events"))).toBe(true);
    expect(setup.state.todos[0].google_event_id).toBe("evt-1");
    // Không token/secret nào xuất hiện trong trang trả về trình duyệt.
    expect(html).toContain("google-calendar-connected");
    expect(html).toContain("nguoidung@gmail.com");
    expect(html).not.toContain("SECRET");
    expect(html).not.toContain("client-secret-456");
    // State dùng một lần: cookie bị xoá.
    expect(response.headers.get("set-cookie")).toMatch(/gcal_oauth_state=;/);
  });

  it("đổi mã gửi đúng client_id, secret, redirect_uri tới Google", async () => {
    const { calls, mock } = googleHandler();
    vi.stubGlobal("fetch", mock);

    await callback(callbackRequest("code=auth-code&state=state-1"));

    const body = new URLSearchParams(String(calls[0].body));
    expect(calls[0].url).toBe("https://oauth2.googleapis.com/token");
    expect(body.get("grant_type")).toBe("authorization_code");
    expect(body.get("code")).toBe("auth-code");
    expect(body.get("redirect_uri")).toBe(`${ORIGIN}/api/google-calendar/callback`);
  });

  it("bật nhiều lần: chỉ có một dòng kết nối, không tạo liên kết trùng", async () => {
    setup.state.connection = linkedConnection({ user_id: "user-1" });
    vi.stubGlobal("fetch", googleHandler().mock);

    await callback(callbackRequest("code=a&state=state-1"));
    await callback(callbackRequest("code=b&state=state-1"));

    const upserts = setup.state.writes.filter((w) => w.op === "upsert");
    expect(upserts).toHaveLength(2);
    expect(upserts.every((w) => (w.values as { user_id: string }).user_id === "user-1")).toBe(true);
    expect(setup.state.connection).toMatchObject({ enabled: true });
  });

  it("người dùng từ chối quyền (access_denied): không lưu liên kết, thông báo huỷ", async () => {
    const { calls, mock } = googleHandler();
    vi.stubGlobal("fetch", mock);

    const response = await callback(callbackRequest("error=access_denied&state=state-1"));
    const html = await response.text();

    expect(response.status).toBe(400);
    expect(html).toContain("từ chối hoặc huỷ");
    expect(setup.state.connection).toBeNull();
    expect(setup.state.writes).toHaveLength(0);
    expect(calls).toHaveLength(0);
  });

  it("lỗi khác từ Google: không lưu liên kết và không phản chiếu mã lỗi thô vào trang", async () => {
    const response = await callback(
      callbackRequest("error=%3Cscript%3Ealert(1)%3C%2Fscript%3E&state=state-1"),
    );
    const html = await response.text();

    expect(setup.state.connection).toBeNull();
    expect(html).toContain("Google không cấp được quyền");
    expect(html).not.toContain("alert(1)");
  });

  it.each([
    ["thiếu state", "code=c", "gcal_oauth_state=state-1"],
    ["state sai", "code=c&state=khac", "gcal_oauth_state=state-1"],
    ["thiếu cookie state", "code=c&state=state-1", ""],
    ["state rỗng", "code=c&state=", "gcal_oauth_state=state-1"],
  ])("state không hợp lệ (%s): từ chối, không gọi Google, không lưu gì", async (_n, query, cookie) => {
    const { calls, mock } = googleHandler();
    vi.stubGlobal("fetch", mock);

    const response = await callback(callbackRequest(query, cookie));
    const html = await response.text();

    expect(response.status).toBe(400);
    expect(html).toContain("không hợp lệ hoặc đã hết hạn");
    expect(calls).toHaveLength(0);
    expect(setup.state.writes).toHaveLength(0);
  });

  it("có state đúng nhưng thiếu code: từ chối", async () => {
    const response = await callback(callbackRequest("state=state-1"));
    expect(response.status).toBe(400);
    expect(setup.state.connection).toBeNull();
  });

  it("chưa đăng nhập: chuyển tới /login, không đổi mã", async () => {
    h.client = {
      ...setup.client,
      auth: { getUser: async () => ({ data: { user: null } }) },
    };
    const { calls, mock } = googleHandler();
    vi.stubGlobal("fetch", mock);

    const response = await callback(callbackRequest("code=c&state=state-1"));

    expect(response.headers.get("location")).toBe(`${ORIGIN}/login`);
    expect(calls).toHaveLength(0);
  });

  it("Google từ chối đổi mã: báo lỗi, không lưu, trang không chứa mã hay secret", async () => {
    vi.stubGlobal(
      "fetch",
      googleHandler({
        token: () => jsonResponse(400, { error: "invalid_grant", error_description: "code auth-code" }),
      }).mock,
    );

    const response = await callback(callbackRequest("code=auth-code&state=state-1"));
    const html = await response.text();

    expect(response.status).toBe(400);
    expect(setup.state.connection).toBeNull();
    expect(html).toContain("google-calendar-error");
    expect(html).not.toContain("auth-code");
    expect(html).not.toContain("client-secret-456");
  });

  it("lỗi mạng khi đổi mã: báo lỗi, không lưu", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("fetch failed");
    }));

    const response = await callback(callbackRequest("code=c&state=state-1"));

    expect(response.status).toBe(400);
    expect(setup.state.connection).toBeNull();
  });

  it("người dùng bỏ chọn quyền Calendar: không lưu liên kết và thu hồi token vừa cấp", async () => {
    const { calls, mock } = googleHandler({
      token: () =>
        jsonResponse(200, {
          ...CALENDAR_BODY,
          scope: "https://www.googleapis.com/auth/userinfo.email",
        }),
    });
    vi.stubGlobal("fetch", mock);

    const response = await callback(callbackRequest("code=c&state=state-1"));
    const html = await response.text();

    expect(response.status).toBe(400);
    expect(html).toContain("chưa cấp quyền truy cập Google Calendar");
    expect(setup.state.connection).toBeNull();
    expect(calls.some((c) => c.url.includes("/revoke"))).toBe(true);
  });

  it("Google không trả refresh token: không lưu liên kết", async () => {
    vi.stubGlobal(
      "fetch",
      googleHandler({
        token: () =>
          jsonResponse(200, { ...CALENDAR_BODY, refresh_token: undefined }),
      }).mock,
    );

    const response = await callback(callbackRequest("code=c&state=state-1"));

    expect(response.status).toBe(400);
    expect(setup.state.connection).toBeNull();
  });

  it("không lưu được kết nối vào DB: báo lỗi và thu hồi token, không đồng bộ", async () => {
    setup.state.failures.add("google_calendar_connections.upsert");
    const { calls, mock } = googleHandler();
    vi.stubGlobal("fetch", mock);

    const response = await callback(callbackRequest("code=c&state=state-1"));
    const html = await response.text();

    expect(response.status).toBe(400);
    expect(html).toContain("Không thể lưu kết nối");
    expect(html).not.toContain("boom-secret");
    expect(calls.some((c) => c.url.includes("/revoke"))).toBe(true);
    expect(calls.some((c) => c.url.includes("/calendars/primary/events"))).toBe(false);
  });

  it("liên kết thành công nhưng đồng bộ lỗi: vẫn báo đã liên kết kèm cảnh báo, Todo không đổi", async () => {
    const before = JSON.stringify(setup.state.todos);
    vi.stubGlobal(
      "fetch",
      installFetch((call) => {
        if (call.url.includes("/token")) return jsonResponse(200, CALENDAR_BODY);
        if (call.url.includes("userinfo")) return jsonResponse(200, { email: "a@b.c" });
        return jsonResponse(503, {});
      }).mock,
    );
    vi.spyOn(globalThis, "setTimeout").mockImplementation(((fn: () => void) => {
      fn();
      return 0;
    }) as never);

    const response = await callback(callbackRequest("code=c&state=state-1"));
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(setup.state.connection).toMatchObject({ enabled: true });
    expect(html).toContain("Chưa đồng bộ hết lịch");
    expect(JSON.stringify(setup.state.todos)).toBe(before);
  });

  it("email chứa ký tự HTML được thoát, không chèn được script", async () => {
    vi.stubGlobal(
      "fetch",
      installFetch((call) => {
        if (call.url.includes("/token")) return jsonResponse(200, CALENDAR_BODY);
        if (call.url.includes("userinfo")) {
          return jsonResponse(200, { email: "</script><img src=x onerror=alert(1)>" });
        }
        return jsonResponse(200, { id: "e" });
      }).mock,
    );

    const html = await (await callback(callbackRequest("code=c&state=state-1"))).text();

    expect(html).not.toContain("<img src=x");
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });
});
