import { NextRequest, NextResponse } from "next/server";
import { buildGoogleAuthUrl, getGoogleOAuthConfig } from "@/lib/google-calendar";
import { renderPopupHtml } from "@/lib/google-calendar-popup";
import { createClient } from "@/lib/supabase/server";

const STATE_COOKIE = "gcal_oauth_state";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
  }

  const config = getGoogleOAuthConfig(request.nextUrl.origin);
  if (!config.configured) {
    // Báo lỗi dễ hiểu cho cả popup lẫn cửa sổ chính; kết nối vẫn ở trạng thái tắt.
    return new NextResponse(
      renderPopupHtml({
        ok: false,
        error:
          "Server chưa cấu hình Google OAuth (thiếu GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET). Hãy liên hệ quản trị viên.",
      }),
      {
        status: 400,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      },
    );
  }

  const state = crypto.randomUUID();
  const authUrl = buildGoogleAuthUrl(config, state);
  const response = NextResponse.redirect(authUrl);
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
    secure: request.nextUrl.protocol === "https:",
  });
  return response;
}
