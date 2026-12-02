import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUser, updateUser, redirect } = vi.hoisted(() => ({
  getUser: vi.fn(),
  updateUser: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { getUser, updateUser } })),
}));
vi.mock("next/navigation", () => ({ redirect }));

import { updatePassword } from "@/app/reset-password/actions";

function form(password: string, confirmPassword: string) {
  const formData = new FormData();
  formData.set("password", password);
  formData.set("confirmPassword", confirmPassword);
  return formData;
}

describe("updatePassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: { id: "u" } }, error: null });
  });

  it("thành công: đổi mật khẩu rồi chuyển về /", async () => {
    updateUser.mockResolvedValue({ data: {}, error: null });
    await expect(updatePassword({}, form("matkhau1", "matkhau1"))).rejects.toThrow(
      "NEXT_REDIRECT:/",
    );
    expect(updateUser).toHaveBeenCalledWith({ password: "matkhau1" });
  });

  it("hai ô không khớp: báo lỗi, không gọi Supabase", async () => {
    const result = await updatePassword({}, form("matkhau1", "matkhau2"));
    expect(result.error).toBe("Hai mật khẩu không khớp.");
    expect(updateUser).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("quá ngắn: báo lỗi độ dài tối thiểu", async () => {
    const result = await updatePassword({}, form("12345", "12345"));
    expect(result.error).toMatch(/ít nhất 6 ký tự/);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("để trống: báo lỗi", async () => {
    const result = await updatePassword({}, form("", ""));
    expect(result.error).toMatch(/Vui lòng/);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("chưa có phiên: báo lỗi, không đổi mật khẩu", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    const result = await updatePassword({}, form("matkhau1", "matkhau1"));
    expect(result.error).toMatch(/hết hạn/);
    expect(updateUser).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("Supabase báo weak_password: ánh xạ sang tiếng Việt", async () => {
    updateUser.mockResolvedValue({ data: null, error: { code: "weak_password" } });
    const result = await updatePassword({}, form("matkhau1", "matkhau1"));
    expect(result.error).toBe("Mật khẩu quá yếu. Vui lòng chọn mật khẩu dài hơn.");
    expect(redirect).not.toHaveBeenCalled();
  });

  it("Supabase lỗi khác: báo lỗi chung bằng tiếng Việt", async () => {
    updateUser.mockResolvedValue({ data: null, error: { code: "unexpected" } });
    const result = await updatePassword({}, form("matkhau1", "matkhau1"));
    expect(result.error).toBe("Không thể đặt lại mật khẩu. Vui lòng thử lại.");
  });

  it("ném lỗi mạng: báo lỗi kết nối", async () => {
    updateUser.mockRejectedValue(new Error("network"));
    const result = await updatePassword({}, form("matkhau1", "matkhau1"));
    expect(result.error).toMatch(/kết nối/);
  });
});
