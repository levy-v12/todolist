import { describe, expect, it } from "vitest";
import { authRedirectTarget } from "@/lib/supabase/auth-routes";

describe("authRedirectTarget", () => {
  it("chưa đăng nhập vào / thì chuyển sang /login", () => {
    expect(authRedirectTarget("/", false)).toBe("/login");
  });

  it("chưa đăng nhập vào /login và /register thì cho đi tiếp", () => {
    expect(authRedirectTarget("/login", false)).toBeNull();
    expect(authRedirectTarget("/register", false)).toBeNull();
  });

  it("đã đăng nhập vào /login và /register thì chuyển về /", () => {
    expect(authRedirectTarget("/login", true)).toBe("/");
    expect(authRedirectTarget("/register", true)).toBe("/");
  });

  it("đã đăng nhập vào / thì cho đi tiếp", () => {
    expect(authRedirectTarget("/", true)).toBeNull();
  });
});

describe("authRedirectTarget: quên / đặt lại mật khẩu", () => {
  it("chưa đăng nhập vào /forgot-password và route xác nhận thì cho đi tiếp", () => {
    expect(authRedirectTarget("/forgot-password", false)).toBeNull();
    expect(authRedirectTarget("/auth/confirm", false)).toBeNull();
  });

  it("đã đăng nhập vào /forgot-password thì chuyển về /", () => {
    expect(authRedirectTarget("/forgot-password", true)).toBe("/");
  });

  it("route xác nhận cho đi tiếp cả khi đã đăng nhập", () => {
    expect(authRedirectTarget("/auth/confirm", true)).toBeNull();
  });

  it("/reset-password cần đăng nhập: chưa có phiên thì chuyển đi, có phiên thì cho vào", () => {
    expect(authRedirectTarget("/reset-password", false)).toBe("/login");
    expect(authRedirectTarget("/reset-password", true)).toBeNull();
  });
});
