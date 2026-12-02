import { beforeEach, describe, expect, it, vi } from "vitest";

const { resetPasswordForEmail, headersGet } = vi.hoisted(() => ({
  resetPasswordForEmail: vi.fn(),
  headersGet: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { resetPasswordForEmail } })),
}));
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: headersGet })),
}));

import { requestPasswordReset } from "@/app/forgot-password/actions";

const FORGOT_PASSWORD_MESSAGE =
  "Nếu email này đã đăng ký, chúng tôi đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.";

function form(email: string) {
  const formData = new FormData();
  formData.set("email", email);
  return formData;
}

describe("requestPasswordReset", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersGet.mockImplementation((name: string) =>
      name === "host" ? "app.example.vn" : null,
    );
  });

  it("email hợp lệ: gọi Supabase với redirectTo về route xác nhận của app và trả thông báo trung tính", async () => {
    resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    const result = await requestPasswordReset({}, form(" a@b.vn "));
    expect(resetPasswordForEmail).toHaveBeenCalledWith("a@b.vn", {
      redirectTo: "https://app.example.vn/auth/confirm",
    });
    expect(result).toEqual({ message: FORGOT_PASSWORD_MESSAGE });
  });

  it("dùng x-forwarded-host và x-forwarded-proto khi có; localhost dùng http", async () => {
    resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    headersGet.mockImplementation((name: string) =>
      ({ "x-forwarded-host": "prod.example.vn", "x-forwarded-proto": "https" })[
        name
      ] ?? null,
    );
    await requestPasswordReset({}, form("a@b.vn"));
    expect(resetPasswordForEmail.mock.calls[0][1].redirectTo).toBe(
      "https://prod.example.vn/auth/confirm",
    );

    headersGet.mockImplementation((name: string) =>
      name === "host" ? "localhost:3000" : null,
    );
    await requestPasswordReset({}, form("a@b.vn"));
    expect(resetPasswordForEmail.mock.calls[1][1].redirectTo).toBe(
      "http://localhost:3000/auth/confirm",
    );
  });

  it("thông báo giống nhau cho mọi email khi Supabase không lỗi (không lộ email đã đăng ký)", async () => {
    resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    const known = await requestPasswordReset({}, form("co@b.vn"));
    const unknown = await requestPasswordReset({}, form("khong@b.vn"));
    expect(known).toEqual(unknown);
  });

  it("email rỗng: báo lỗi tiếng Việt, không gọi Supabase", async () => {
    const result = await requestPasswordReset({}, form("   "));
    expect(result.error).toBe("Vui lòng nhập email.");
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("giới hạn tần suất: báo thao tác quá nhanh", async () => {
    resetPasswordForEmail.mockResolvedValue({
      data: null,
      error: { code: "over_email_send_rate_limit" },
    });
    const result = await requestPasswordReset({}, form("a@b.vn"));
    expect(result.error).toMatch(/quá nhanh/);
    expect(result.message).toBeUndefined();
  });

  it("lỗi gửi khác: báo lỗi tiếng Việt", async () => {
    resetPasswordForEmail.mockResolvedValue({ data: null, error: { code: "x" } });
    const result = await requestPasswordReset({}, form("a@b.vn"));
    expect(result.error).toBe(
      "Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại.",
    );
  });

  it("ném lỗi mạng: báo lỗi kết nối", async () => {
    resetPasswordForEmail.mockRejectedValue(new Error("network"));
    const result = await requestPasswordReset({}, form("a@b.vn"));
    expect(result.error).toMatch(/kết nối/);
  });
});
