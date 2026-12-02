import { ResetPasswordForm } from "../auth-form";
import { AuthPage } from "../auth-page";
import { updatePassword } from "./actions";

export const metadata = {
  title: "Đặt lại mật khẩu - Việc cần làm",
};

export default function ResetPasswordPage() {
  return (
    <AuthPage title="Đặt lại mật khẩu" guestOnly={false}>
      <p className="text-sm text-zinc-700">
        Nhập mật khẩu mới cho tài khoản của bạn (ít nhất 6 ký tự).
      </p>
      <ResetPasswordForm action={updatePassword} />
    </AuthPage>
  );
}
