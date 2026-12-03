import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const RESET_PATH = "/reset-password";

function redirectTo(request: NextRequest, path: string) {
  const url = new URL(path, request.nextUrl.origin);
  return NextResponse.redirect(url);
}

function failure(request: NextRequest) {
  return redirectTo(request, "/forgot-password?error=invalid_link");
}

// Xác nhận liên kết đặt lại mật khẩu trong email. Bỏ qua mọi tham số `next`:
// thành công luôn chuyển tới /reset-password của chính origin. Chỉ nhận loại `recovery`,
// nên không thể dùng làm đường đăng nhập bằng magic link. Không nhận `code`
// (PKCE): kiểu của thư viện không cho biết chắc `code` đó thuộc luồng recovery.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type");

  try {
    if (tokenHash) {
      if (type !== "recovery") return failure(request);
      const supabase = await createClient();
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });
      return error ? failure(request) : redirectTo(request, RESET_PATH);
    }
  } catch {
    return failure(request);
  }

  return failure(request);
}
