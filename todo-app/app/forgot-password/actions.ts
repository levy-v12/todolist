"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { AuthState } from "../login/actions";

const FORGOT_PASSWORD_MESSAGE =
  "Nếu email này đã đăng ký, chúng tôi đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.";

// Origin của chính app, suy từ request (không hardcode, không thêm biến môi trường).
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0].trim();
  const proto =
    forwardedProto ??
    (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}

export async function requestPasswordReset(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Vui lòng nhập email." };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${await requestOrigin()}/auth/confirm`,
    });
    if (error) {
      if (
        error.code === "over_request_rate_limit" ||
        error.code === "over_email_send_rate_limit"
      ) {
        return { error: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút." };
      }
      return { error: "Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại." };
    }
  } catch {
    return { error: "Không thể kết nối tới máy chủ. Vui lòng thử lại." };
  }

  return { message: FORGOT_PASSWORD_MESSAGE };
}
