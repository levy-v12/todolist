import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { verifyOtp, exchangeCodeForSession } = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  exchangeCodeForSession: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { verifyOtp, exchangeCodeForSession },
  })),
}));

import { GET } from "@/app/auth/confirm/route";

function call(query: string) {
  return GET(new NextRequest(`https://app.example.vn/auth/confirm?${query}`));
}
function location(res: Response) {
  return new URL(res.headers.get("location")!);
}

describe("GET /auth/confirm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyOtp.mockResolvedValue({ data: {}, error: null });
  });

  it("token_hash + type=recovery hợp lệ: verifyOtp rồi chuyển tới /reset-password", async () => {
    const res = await call("token_hash=abc&type=recovery&next=/reset-password");
    expect(verifyOtp).toHaveBeenCalledWith({
      token_hash: "abc",
      type: "recovery",
    });
    expect(location(res).pathname).toBe("/reset-password");
    expect(location(res).origin).toBe("https://app.example.vn");
  });

  it("không có next: mặc định /reset-password", async () => {
    const res = await call("token_hash=abc&type=recovery");
    expect(location(res).pathname).toBe("/reset-password");
  });

  it.each(["magiclink", "signup", "email", "invite", "email_change", ""])(
    "loại %j không phải recovery: từ chối, không gọi verifyOtp",
    async (type) => {
      const res = await call(`token_hash=abc&type=${type}`);
      expect(verifyOtp).not.toHaveBeenCalled();
      expect(location(res).pathname).toBe("/forgot-password");
      expect(location(res).searchParams.get("error")).toBe("invalid_link");
    },
  );

  it("thiếu tham số: chuyển về /forgot-password kèm mã lỗi", async () => {
    for (const q of ["", "type=recovery", "next=/reset-password"]) {
      const res = await call(q);
      expect(location(res).pathname).toBe("/forgot-password");
      expect(location(res).searchParams.get("error")).toBe("invalid_link");
    }
    expect(verifyOtp).not.toHaveBeenCalled();
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("Supabase báo lỗi (hết hạn): chuyển về /forgot-password kèm mã lỗi", async () => {
    verifyOtp.mockResolvedValue({ data: {}, error: { code: "otp_expired" } });
    const res = await call("token_hash=abc&type=recovery");
    expect(location(res).pathname).toBe("/forgot-password");
    expect(location(res).searchParams.get("error")).toBe("invalid_link");
  });

  it("Supabase ném lỗi: chuyển về /forgot-password", async () => {
    verifyOtp.mockRejectedValue(new Error("network"));
    const res = await call("token_hash=abc&type=recovery");
    expect(location(res).pathname).toBe("/forgot-password");
  });

  it.each([
    "https://evil.example/x",
    "//evil.example",
    "/\\evil.example",
    "evil.example",
    "javascript:alert(1)",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "/\t\\evil.example",
    "/trang-khac",
    "/",
  ])("next=%j bị bỏ qua: luôn chuyển tới /reset-password của chính origin", async (next) => {
    const res = await call(
      `token_hash=abc&type=recovery&next=${encodeURIComponent(next)}`,
    );
    const target = location(res);
    expect(target.origin).toBe("https://app.example.vn");
    expect(target.pathname).toBe("/reset-password");
    expect(target.search).toBe("");
  });

  it("tham số code (PKCE) không được hỗ trợ: từ chối, không đổi phiên", async () => {
    const res = await call("code=xyz&next=/");
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    expect(location(res).pathname).toBe("/forgot-password");
    expect(location(res).searchParams.get("error")).toBe("invalid_link");
  });
});
