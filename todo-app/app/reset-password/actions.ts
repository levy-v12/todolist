"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AuthState } from "../login/actions";

const MIN_PASSWORD_LENGTH = 6;

export async function updatePassword(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!password || !confirm) {
    return { error: "Vui lòng nhập mật khẩu mới và nhập lại mật khẩu." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`,
    };
  }
  if (password !== confirm) {
    return { error: "Hai mật khẩu không khớp." };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return {
        error:
          "Phiên đặt lại mật khẩu đã hết hạn. Vui lòng gửi lại yêu cầu quên mật khẩu.",
      };
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      switch (error.code) {
        case "weak_password":
          return { error: "Mật khẩu quá yếu. Vui lòng chọn mật khẩu dài hơn." };
        case "same_password":
          return { error: "Mật khẩu mới phải khác mật khẩu hiện tại." };
        case "over_request_rate_limit":
          return { error: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút." };
        default:
          return { error: "Không thể đặt lại mật khẩu. Vui lòng thử lại." };
      }
    }
  } catch {
    return { error: "Không thể kết nối tới máy chủ. Vui lòng thử lại." };
  }

  redirect("/");
}
