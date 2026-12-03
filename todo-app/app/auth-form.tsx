"use client";

import { useActionState, useState, type ReactNode } from "react";
import { EyeIcon, EyeOffIcon } from "./icons";
import type { AuthState } from "./login/actions";

const initialState: AuthState = {};

const inputClass =
  "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export const authLinkClass =
  "rounded-sm font-medium text-blue-700 underline hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

// Ô mật khẩu có nút mắt ẩn/hiện, mặc định ẩn. Nút không gửi form.
export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  minLength,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-zinc-800">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          className={`${inputClass} pr-11`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-zinc-600 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {visible ? (
            <EyeOffIcon className="size-5" />
          ) : (
            <EyeIcon className="size-5" />
          )}
        </button>
      </div>
    </div>
  );
}

const submitClass =
  "w-full rounded-md bg-blue-600 px-4 py-2 text-base font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60";

function StateMessages({ state }: { state: AuthState }) {
  return (
    <>
      {state.error ? (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p role="status" className="text-sm text-green-800">
          {state.message}
        </p>
      ) : null}
    </>
  );
}

// Form một ô email để nhận liên kết đặt lại mật khẩu.
export function ForgotPasswordForm({
  action,
  initialError,
  children,
}: {
  action: (prevState: AuthState, formData: FormData) => Promise<AuthState>;
  initialError?: string;
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(
    action,
    initialError ? { error: initialError } : initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-zinc-800">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </div>
      <StateMessages state={state} />
      <button type="submit" disabled={pending} className={submitClass}>
        Gửi liên kết đặt lại mật khẩu
      </button>
      {children}
    </form>
  );
}

// Form đặt mật khẩu mới: hai ô, mỗi ô một nút mắt riêng.
export function ResetPasswordForm({
  action,
}: {
  action: (prevState: AuthState, formData: FormData) => Promise<AuthState>;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <PasswordField
        id="password"
        name="password"
        label="Mật khẩu mới"
        autoComplete="new-password"
        minLength={6}
      />
      <PasswordField
        id="confirm-password"
        name="confirmPassword"
        label="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        minLength={6}
      />
      <StateMessages state={state} />
      <button type="submit" disabled={pending} className={submitClass}>
        Đặt lại mật khẩu
      </button>
    </form>
  );
}

// Form email + mật khẩu dùng chung; `action` là Server Action truyền từ trang.
export function AuthForm({
  action,
  submitLabel,
  passwordAutoComplete,
  children,
}: {
  action: (prevState: AuthState, formData: FormData) => Promise<AuthState>;
  submitLabel: string;
  passwordAutoComplete: "current-password" | "new-password";
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-zinc-800">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </div>
      <PasswordField
        id="password"
        name="password"
        label="Mật khẩu"
        autoComplete={passwordAutoComplete}
      />

      <StateMessages state={state} />

      <button type="submit" disabled={pending} className={submitClass}>
        {submitLabel}
      </button>

      {children}
    </form>
  );
}
