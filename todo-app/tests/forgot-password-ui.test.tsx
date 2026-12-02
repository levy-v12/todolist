// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: async () => ({ data: { user: null } }) },
  })),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => ({ get: () => null })) }));

import ForgotPasswordPage from "@/app/forgot-password/page";
import LoginPage from "@/app/login/page";

afterEach(cleanup);

const INVALID_LINK_MESSAGE =
  "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại yêu cầu.";

// AuthPage chỉ bọc khung và kiểm phiên (đã có test riêng); lấy phần nội dung
// bên trong. ForgotPasswordContent là Server Component bất đồng bộ nên gọi trực
// tiếp rồi render kết quả.
type AnyElement = { props: { children: AnyElement } & Record<string, unknown>; type: unknown };

async function renderForgot(error?: string | string[]) {
  const page = ForgotPasswordPage({
    searchParams: Promise.resolve(error === undefined ? {} : { error }),
  }) as unknown as AnyElement;
  const content = page.props.children;
  const Content = content.type as (p: unknown) => Promise<React.ReactElement>;
  render(await Content(content.props));
}

describe("giao diện quên mật khẩu", () => {
  it("/login có liên kết 'Quên mật khẩu?' trỏ tới /forgot-password", () => {
    const page = LoginPage() as unknown as AnyElement;
    render(page.props.children as unknown as React.ReactElement);
    expect(screen.getByRole("link", { name: "Quên mật khẩu?" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
  });

  it("/forgot-password: ô email có nhãn, nút gửi và liên kết quay lại đăng nhập", async () => {
    await renderForgot();
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toBeRequired();
    expect(
      screen.getByRole("button", { name: "Gửi liên kết đặt lại mật khẩu" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Quay lại đăng nhập" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.queryByText(INVALID_LINK_MESSAGE)).not.toBeInTheDocument();
  });

  it("error=invalid_link: hiện thông báo cố định", async () => {
    await renderForgot("invalid_link");
    expect(screen.getByText(INVALID_LINK_MESSAGE)).toBeInTheDocument();
  });

  it.each(["<b>lạ</b>", "mã_lạ", "constructor", "__proto__", "toString"])(
    "error=%j (mã lạ): không hiện thông báo lỗi và không in lại chuỗi từ URL",
    async (code) => {
      await renderForgot(code);
      expect(screen.queryByText(INVALID_LINK_MESSAGE)).not.toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(document.body.textContent).not.toContain(code);
    },
  );
});
