// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthForm, ResetPasswordForm } from "@/app/auth-form";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

afterEach(cleanup);

const noop = async () => ({});

describe("nút mắt ẩn/hiện mật khẩu", () => {
  it("đăng nhập: mặc định ẩn, bấm thì hiện, bấm lần nữa thì ẩn lại", () => {
    render(
      <AuthForm
        action={noop}
        submitLabel="Đăng nhập"
        passwordAutoComplete="current-password"
      />,
    );
    const input = screen.getByLabelText("Mật khẩu");
    expect(input).toHaveAttribute("type", "password");
    const button = screen.getByRole("button", { name: "Hiện mật khẩu" });
    expect(button).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(button);
    expect(input).toHaveAttribute("type", "text");
    const hide = screen.getByRole("button", { name: "Ẩn mật khẩu" });
    expect(hide).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(hide);
    expect(input).toHaveAttribute("type", "password");
  });

  it("nút là type=button và không gửi form", () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    const { container } = render(
      <AuthForm
        action={noop}
        submitLabel="Đăng ký tài khoản"
        passwordAutoComplete="new-password"
      />,
    );
    const form = container.querySelector("form")!;
    form.addEventListener("submit", onSubmit);
    const button = screen.getByRole("button", { name: "Hiện mật khẩu" });
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("giữ id, name, autoComplete của ô mật khẩu", () => {
    render(
      <AuthForm
        action={noop}
        submitLabel="Đăng ký tài khoản"
        passwordAutoComplete="new-password"
      />,
    );
    const input = screen.getByLabelText("Mật khẩu");
    expect(input).toHaveAttribute("id", "password");
    expect(input).toHaveAttribute("name", "password");
    expect(input).toHaveAttribute("autocomplete", "new-password");
  });

  it("đặt lại mật khẩu: hai ô, mỗi ô một nút độc lập, mặc định ẩn", () => {
    render(<ResetPasswordForm action={noop} />);
    const first = screen.getByLabelText("Mật khẩu mới");
    const second = screen.getByLabelText("Nhập lại mật khẩu mới");
    expect(first).toHaveAttribute("type", "password");
    expect(second).toHaveAttribute("type", "password");

    const buttons = screen.getAllByRole("button", { name: "Hiện mật khẩu" });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]);
    expect(first).toHaveAttribute("type", "text");
    expect(second).toHaveAttribute("type", "password");
  });
});
