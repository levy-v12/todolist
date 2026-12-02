import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  exchangeGoogleCode,
  fetchGoogleUserEmail,
  getGoogleOAuthConfig,
  GOOGLE_CALENDAR_SCOPE,
  revokeGoogleToken,
  syncTodosWithGoogleCalendar,
} from "@/lib/google-calendar";
import { renderPopupHtml, type PopupPayload } from "@/lib/google-calendar-popup";
import { createClient } from "@/lib/supabase/server";

const STATE_COOKIE = "gcal_oauth_state";

// State chỉ dùng một lần: mọi phản hồi (kể cả lỗi) đều xoá cookie.
function popupResponse(payload: PopupPayload) {
  const response = new NextResponse(renderPopupHtml(payload), {
    status: payload.ok ? 200 : 400,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
  response.cookies.delete(STATE_COOKIE);
  return response;
}

function isSameState(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get(STATE_COOKIE)?.value;

  // Kiểm tra state trước mọi việc khác để chống giả mạo callback (CSRF).
  if (!state || !expectedState || !isSameState(state, expectedState)) {
    return popupResponse({
      ok: false,
      error: "Phiên xác thực Google không hợp lệ hoặc đã hết hạn.",
    });
  }

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return popupResponse({
      ok: false,
      error:
        oauthError === "access_denied"
          ? "Bạn đã từ chối hoặc huỷ cấp quyền Google Calendar."
          : "Google không cấp được quyền truy cập Google Calendar.",
    });
  }
  if (!code) {
    return popupResponse({
      ok: false,
      error: "Phiên xác thực Google không hợp lệ hoặc đã hết hạn.",
    });
  }

  const config = getGoogleOAuthConfig(request.nextUrl.origin);
  if (!config.configured) {
    return popupResponse({
      ok: false,
      error: "Server chưa cấu hình Google OAuth.",
    });
  }

  try {
    const tokens = await exchangeGoogleCode(config, code);

    // Người dùng có thể bỏ chọn quyền Calendar ở màn hình cấp quyền của Google.
    if (!tokens.scopes.includes(GOOGLE_CALENDAR_SCOPE) || !tokens.refreshToken) {
      await revokeGoogleToken(tokens.refreshToken ?? tokens.accessToken);
      return popupResponse({
        ok: false,
        error: !tokens.scopes.includes(GOOGLE_CALENDAR_SCOPE)
          ? "Bạn chưa cấp quyền truy cập Google Calendar nên chưa thể liên kết."
          : "Google không cấp quyền truy cập lâu dài. Vui lòng thử liên kết lại.",
      });
    }

    const googleEmail = await fetchGoogleUserEmail(tokens.accessToken);

    // Một dòng duy nhất cho mỗi người dùng (khoá chính user_id): bật nhiều lần
    // chỉ ghi đè, không tạo liên kết trùng.
    const { error: upsertErr } = await supabase
      .from("google_calendar_connections")
      .upsert(
        {
          user_id: user.id,
          enabled: true,
          mode: "oauth",
          google_email: googleEmail,
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken,
          expires_at: tokens.expiresAt,
          needs_reauth: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

    if (upsertErr) {
      await revokeGoogleToken(tokens.refreshToken);
      return popupResponse({
        ok: false,
        error: "Không thể lưu kết nối Google Calendar.",
      });
    }

    const syncResult = await syncTodosWithGoogleCalendar(supabase, user.id);

    return popupResponse({
      ok: true,
      email: googleEmail,
      syncedCount: syncResult.syncedCount,
      warning: syncResult.ok
        ? null
        : `Chưa đồng bộ hết lịch: ${syncResult.error ?? "vui lòng bấm Đồng bộ ngay."}`,
    });
  } catch {
    return popupResponse({
      ok: false,
      error: "Không thể hoàn tất liên kết Google Calendar. Vui lòng thử lại.",
    });
  }
}
