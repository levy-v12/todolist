import Link from "next/link";
import { authLinkClass, ForgotPasswordForm } from "../auth-form";
import { AuthPage } from "../auth-page";
import { requestPasswordReset } from "./actions";

export const metadata = {
  title: "Quên mật khẩu - Việc cần làm",
};

// Thông báo cố định theo mã lỗi; không bao giờ in nguyên văn chuỗi lấy từ URL.
const ERROR_MESSAGES: Record<string, string> = {
  invalid_link:
    "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại yêu cầu.",
};

type SearchParams = Promise<{ error?: string | string[] }>;

export default function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <AuthPage title="Quên mật khẩu">
      <ForgotPasswordContent searchParams={searchParams} />
    </AuthPage>
  );
}

// Đọc searchParams trong thành phần con (nằm trong Suspense của AuthPage).
async function ForgotPasswordContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { error } = await searchParams;
  const code = typeof error === "string" ? error : undefined;
  const initialError =
    code && Object.hasOwn(ERROR_MESSAGES, code)
      ? ERROR_MESSAGES[code]
      : undefined;

  return (
    <>
      <p className="text-sm text-zinc-700">
        Nhập email đã đăng ký. Chúng tôi sẽ gửi liên kết để bạn đặt mật khẩu mới.
      </p>
      <ForgotPasswordForm
        action={requestPasswordReset}
        initialError={initialError}
      >
        <p className="text-center text-sm text-zinc-700">
          <Link href="/login" className={authLinkClass}>
            Quay lại đăng nhập
          </Link>
        </p>
      </ForgotPasswordForm>
    </>
  );
}
