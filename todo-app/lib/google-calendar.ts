import { extractPlainTextFromHtml } from "@/lib/note-content";
import { toGoogleReminders } from "@/lib/reminders";
import { toGoogleCalendarRRule, type RepeatRule } from "@/lib/repeat";
import type { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/todos";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type GoogleOAuthConfig =
  | {
      configured: true;
      clientId: string;
      clientSecret: string;
      redirectUri: string;
    }
  | { configured: false };

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_REVOKE_ENDPOINT = "https://oauth2.googleapis.com/revoke";
const GOOGLE_USERINFO_ENDPOINT =
  "https://www.googleapis.com/oauth2/v2/userinfo";
const GOOGLE_CALENDAR_EVENTS_ENDPOINT =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";

export const GOOGLE_CALENDAR_SCOPE =
  "https://www.googleapis.com/auth/calendar.events";
// userinfo.email chỉ dùng để hiển thị tài khoản Google đang liên kết trong Cài đặt.
const GOOGLE_EMAIL_SCOPE = "https://www.googleapis.com/auth/userinfo.email";
const GOOGLE_SCOPES = [GOOGLE_CALENDAR_SCOPE, GOOGLE_EMAIL_SCOPE].join(" ");

// Thời lượng sự kiện và giới hạn mô tả của Google Calendar (8192 ký tự).
const EVENT_DURATION_MS = 60 * 60 * 1000;
const MAX_DESCRIPTION_LENGTH = 8000;

// Thử lại có giới hạn: tối đa 3 lần gọi, chờ 0,5s rồi 1s (hoặc Retry-After, tối
// đa 5s), mỗi lần gọi tối đa 10s.
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 500;
const MAX_RETRY_DELAY_MS = 5_000;

export type GoogleErrorKind =
  | "invalid_grant"
  | "unauthorized"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "unavailable"
  | "network"
  | "timeout"
  | "rejected"
  | "invalid_response"
  | "not_configured"
  | "disconnected";

const ERROR_MESSAGES: Record<GoogleErrorKind, string> = {
  invalid_grant:
    "Quyền truy cập Google Calendar đã hết hạn hoặc bị thu hồi. Vui lòng liên kết lại.",
  unauthorized: "Google từ chối phiên truy cập hiện tại. Vui lòng thử lại.",
  not_found: "Không tìm thấy sự kiện trên Google Calendar.",
  conflict: "Sự kiện đã tồn tại trên Google Calendar.",
  rate_limited:
    "Google Calendar đang giới hạn số lượng yêu cầu. Vui lòng thử lại sau ít phút.",
  unavailable: "Google Calendar tạm thời không khả dụng. Vui lòng thử lại sau.",
  network: "Không kết nối được tới Google. Vui lòng kiểm tra mạng và thử lại.",
  timeout: "Google phản hồi quá chậm. Vui lòng thử lại sau.",
  rejected: "Google Calendar từ chối yêu cầu đồng bộ.",
  invalid_response: "Google trả về dữ liệu không hợp lệ.",
  not_configured: "Server chưa cấu hình Google OAuth.",
  disconnected: "Kết nối Google Calendar đã được ngắt. Đồng bộ đã dừng.",
};

// Lỗi từ Google. Thông báo là chuỗi cố định, không bao giờ chứa nội dung phản
// hồi, token hay secret nên an toàn để ghi log và trả về giao diện.
export class GoogleApiError extends Error {
  readonly kind: GoogleErrorKind;
  readonly status?: number;

  constructor(kind: GoogleErrorKind, status?: number) {
    super(ERROR_MESSAGES[kind]);
    this.name = "GoogleApiError";
    this.kind = kind;
    this.status = status;
  }
}

export const SYNC_FAILED_MESSAGE =
  "Không thể đồng bộ lên Google Calendar. Vui lòng thử lại.";

function logGoogleError(context: string, error: unknown): void {
  // Chỉ ghi loại lỗi và mã HTTP.
  if (error instanceof GoogleApiError) {
    console.error(
      `[google-calendar] ${context}: ${error.kind}${error.status ? ` (HTTP ${error.status})` : ""}`,
    );
  } else {
    console.error(`[google-calendar] ${context}: lỗi không xác định`);
  }
}

export function hasGoogleOAuthEnv(): boolean {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return Boolean(clientId && clientSecret);
}

export function getGoogleOAuthConfig(origin: string): GoogleOAuthConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return { configured: false };
  }
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    `${origin}/api/google-calendar/callback`;

  return {
    configured: true,
    clientId,
    clientSecret,
    redirectUri,
  };
}

export function buildGoogleAuthUrl(
  config: Extract<GoogleOAuthConfig, { configured: true }>,
  state: string,
): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: GOOGLE_SCOPES,
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Gọi HTTP tới Google: timeout, thử lại có giới hạn, phân loại lỗi.
// ---------------------------------------------------------------------------

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutError(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === "TimeoutError" || name === "AbortError";
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function parseRetryAfterMs(response: Response): number | null {
  const raw = response.headers?.get?.("retry-after");
  if (!raw) return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(raw);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

// Google báo vượt hạn mức đôi khi bằng 403 kèm reason rateLimitExceeded.
async function isRateLimit403(response: Response): Promise<boolean> {
  if (response.status !== 403 || typeof response.clone !== "function") {
    return false;
  }
  const body = (await readJson(response.clone())) as {
    error?: { errors?: { reason?: string }[] };
  } | null;
  return Boolean(
    body?.error?.errors?.some(
      (item) =>
        item.reason === "rateLimitExceeded" ||
        item.reason === "userRateLimitExceeded",
    ),
  );
}

async function isRetryableResponse(response: Response): Promise<boolean> {
  return (
    response.status === 429 ||
    response.status >= 500 ||
    (await isRateLimit403(response))
  );
}

function errorForExhaustedResponse(response: Response): GoogleApiError {
  return new GoogleApiError(
    response.status >= 500 ? "unavailable" : "rate_limited",
    response.status,
  );
}

// Trả về Response khi thành công hoặc khi lỗi không đáng thử lại (để nơi gọi tự
// xử lý 400/404/409...). Ném GoogleApiError khi lỗi mạng, timeout, 429 hoặc 5xx
// kéo dài hết số lần thử.
async function googleRequest(
  url: string,
  init: RequestInit,
  options: { retry?: boolean } = {},
): Promise<Response> {
  const attempts = options.retry === false ? 1 : MAX_ATTEMPTS;
  let lastError: GoogleApiError | null = null;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const backoff = BASE_BACKOFF_MS * 2 ** attempt;
    let delay = backoff;

    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok || !(await isRetryableResponse(response))) {
        return response;
      }
      lastError = errorForExhaustedResponse(response);
      const retryAfter = parseRetryAfterMs(response);
      if (retryAfter !== null) delay = Math.max(backoff, retryAfter);
    } catch (error) {
      lastError = new GoogleApiError(
        isTimeoutError(error) ? "timeout" : "network",
      );
    }

    if (attempt + 1 < attempts) {
      await sleep(Math.min(delay, MAX_RETRY_DELAY_MS));
    }
  }

  throw lastError ?? new GoogleApiError("network");
}

async function errorForResponse(response: Response): Promise<GoogleApiError> {
  const status = response.status;
  if (status === 401) return new GoogleApiError("unauthorized", status);
  if (status === 404 || status === 410) {
    return new GoogleApiError("not_found", status);
  }
  if (status === 409) return new GoogleApiError("conflict", status);
  if (status === 429) return new GoogleApiError("rate_limited", status);
  if (status >= 500) return new GoogleApiError("unavailable", status);
  if (await isRateLimit403(response)) {
    return new GoogleApiError("rate_limited", status);
  }
  return new GoogleApiError("rejected", status);
}

async function errorForTokenResponse(
  response: Response,
): Promise<GoogleApiError> {
  const body = (await readJson(response)) as { error?: string } | null;
  if (body?.error === "invalid_grant") {
    return new GoogleApiError("invalid_grant", response.status);
  }
  return new GoogleApiError("rejected", response.status);
}

// ---------------------------------------------------------------------------
// OAuth
// ---------------------------------------------------------------------------

export async function exchangeGoogleCode(
  config: Extract<GoogleOAuthConfig, { configured: true }>,
  code: string,
): Promise<{
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string;
  scopes: string[];
}> {
  const body = new URLSearchParams({
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: config.redirectUri,
    grant_type: "authorization_code",
  });

  // Mã xác thực chỉ dùng được một lần nên không thử lại.
  const response = await googleRequest(
    GOOGLE_TOKEN_ENDPOINT,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    },
    { retry: false },
  );
  if (!response.ok) throw await errorForTokenResponse(response);

  const data = (await readJson(response)) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  } | null;
  if (!data?.access_token) throw new GoogleApiError("invalid_response");

  const expiresInMs = (data.expires_in ?? 3600) * 1000;
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    scopes: (data.scope ?? "").split(/\s+/).filter(Boolean),
  };
}

export async function refreshGoogleAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string,
): Promise<{ accessToken: string; expiresAt: string }> {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const response = await googleRequest(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!response.ok) throw await errorForTokenResponse(response);

  const data = (await readJson(response)) as {
    access_token?: string;
    expires_in?: number;
  } | null;
  if (!data?.access_token) throw new GoogleApiError("invalid_response");

  const expiresInMs = (data.expires_in ?? 3600) * 1000;
  return {
    accessToken: data.access_token,
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
  };
}

// Thu hồi token ở Google. Best effort: mọi lỗi đều bị nuốt, trả về true nếu
// Google xác nhận.
export async function revokeGoogleToken(token: string): Promise<boolean> {
  try {
    const response = await googleRequest(
      GOOGLE_REVOKE_ENDPOINT,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token }).toString(),
      },
      { retry: false },
    );
    return response.ok;
  } catch {
    return false;
  }
}

export async function fetchGoogleUserEmail(
  accessToken: string,
): Promise<string | null> {
  try {
    const response = await googleRequest(
      GOOGLE_USERINFO_ENDPOINT,
      { headers: { Authorization: `Bearer ${accessToken}` } },
      { retry: false },
    );
    if (!response.ok) return null;
    const data = (await readJson(response)) as { email?: string } | null;
    return data?.email ?? null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Ánh xạ Todo -> sự kiện
// ---------------------------------------------------------------------------

export type CalendarTodo = {
  id?: string;
  title: string;
  due_at: string;
  content?: string | null;
  reminder_minutes?: number | null;
  google_event_id?: string | null;
  repeat_rule?: RepeatRule | null;
};

export function buildCalendarEventPayload(todo: {
  title: string;
  due_at: string;
  // Không dùng: trạng thái hoàn thành không ảnh hưởng tới sự kiện.
  is_done?: boolean;
  content?: string | null;
  reminder_minutes?: number | null;
  repeat_rule?: RepeatRule | null;
}) {
  const start = new Date(todo.due_at);
  const end = new Date(start.getTime() + EVENT_DURATION_MS);
  const rrule = toGoogleCalendarRRule(todo.repeat_rule);
  return {
    summary: todo.title,
    // Luôn gửi mô tả (chuỗi rỗng nếu Todo không có) để PATCH xoá được mô tả cũ.
    description: extractPlainTextFromHtml(todo.content).slice(
      0,
      MAX_DESCRIPTION_LENGTH,
    ),
    // Thời điểm tuyệt đối theo UTC: Google tự hiển thị theo múi giờ lịch của
    // người dùng, không lệch ngày giờ.
    start: {
      dateTime: start.toISOString(),
      timeZone: "UTC",
    },
    end: {
      dateTime: end.toISOString(),
      timeZone: "UTC",
    },
    ...(rrule ? { recurrence: [rrule] } : {}),
    reminders: toGoogleReminders(todo.reminder_minutes),
    status: "confirmed",
  };
}

// Id sự kiện suy ra từ id Todo (Google cho phép tự đặt id gồm a-v và 0-9). Nhờ
// vậy tạo sự kiện lặp lại luôn trúng cùng một id và không bao giờ trùng, kể cả
// khi lần đồng bộ trước tạo xong sự kiện nhưng chưa kịp ghi id vào Todo.
export function googleEventIdForTodo(todoId?: string | null): string | null {
  if (!isUuid(todoId)) return null;
  return todoId.replace(/-/g, "").toLowerCase();
}

function eventUrl(eventId: string): string {
  return `${GOOGLE_CALENDAR_EVENTS_ENDPOINT}/${encodeURIComponent(eventId)}`;
}

async function readEvent(
  response: Response,
): Promise<{ eventId: string; htmlLink: string | null }> {
  const data = (await readJson(response)) as {
    id?: string;
    htmlLink?: string;
  } | null;
  if (!data?.id) throw new GoogleApiError("invalid_response");
  return { eventId: data.id, htmlLink: data.htmlLink ?? null };
}

function jsonRequest(
  accessToken: string,
  method: string,
  payload: unknown,
): RequestInit {
  return {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  };
}

export async function upsertGoogleCalendarEvent(
  accessToken: string,
  todo: CalendarTodo,
): Promise<{ eventId: string; htmlLink: string | null }> {
  const payload = buildCalendarEventPayload(todo);

  if (todo.google_event_id) {
    const response = await googleRequest(
      eventUrl(todo.google_event_id),
      jsonRequest(accessToken, "PATCH", payload),
    );
    if (response.ok) return readEvent(response);
    // Sự kiện không còn (bị xoá trên Google, hoặc liên kết lại bằng tài khoản
    // khác): tạo sự kiện mới thay vì báo lỗi.
    if (response.status !== 404 && response.status !== 410) {
      throw await errorForResponse(response);
    }
  }

  const customId = googleEventIdForTodo(todo.id);
  const created = await googleRequest(
    GOOGLE_CALENDAR_EVENTS_ENDPOINT,
    jsonRequest(accessToken, "POST", customId ? { ...payload, id: customId } : payload),
  );
  if (created.ok) return readEvent(created);

  // Id đã có sẵn (sự kiện được tạo ở lần đồng bộ trước): cập nhật nó.
  if (created.status === 409 && customId) {
    const updated = await googleRequest(
      eventUrl(customId),
      jsonRequest(accessToken, "PATCH", payload),
    );
    if (updated.ok) return readEvent(updated);
    throw await errorForResponse(updated);
  }
  throw await errorForResponse(created);
}

// Xoá sự kiện. Sự kiện đã không còn (404/410) được coi là đã xoá thành công.
export async function deleteGoogleCalendarEvent(
  accessToken: string,
  eventId: string,
): Promise<void> {
  const response = await googleRequest(eventUrl(eventId), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (response.ok || response.status === 404 || response.status === 410) return;
  throw await errorForResponse(response);
}

// ---------------------------------------------------------------------------
// Kết nối và token phía server
// ---------------------------------------------------------------------------

type ConnectionRow = {
  enabled: boolean;
  mode: string;
  google_email: string | null;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
};

const CONNECTION_COLUMNS =
  "enabled, mode, google_email, access_token, refresh_token, expires_at";

// Chỉ coi là đã liên kết khi có kết nối OAuth thật đang bật. Dòng mode = 'demo'
// (từ chế độ demo đã gỡ) luôn là chưa liên kết.
export function isGoogleLinked(
  conn: Pick<ConnectionRow, "enabled" | "mode"> | null | undefined,
): boolean {
  return Boolean(conn && conn.enabled && conn.mode === "oauth");
}

async function markConnectionUnlinked(
  supabase: Supabase,
  userId: string,
  needsReauth: boolean,
): Promise<void> {
  await supabase
    .from("google_calendar_connections")
    .update({
      enabled: false,
      google_email: null,
      access_token: null,
      refresh_token: null,
      expires_at: null,
      needs_reauth: needsReauth,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
}

type GoogleSession = {
  accessToken: string;
  refreshedAfterRejection: boolean;
  refresh: () => Promise<string>;
};

// Làm mới access token bằng refresh token. Refresh token bị thu hồi / hết hạn
// (invalid_grant) hoặc không có: chuyển kết nối về chưa liên kết, xoá token.
async function refreshAndStoreToken(
  supabase: Supabase,
  userId: string,
  conn: ConnectionRow,
): Promise<string> {
  if (!conn.refresh_token) {
    await markConnectionUnlinked(supabase, userId, true);
    throw new GoogleApiError("invalid_grant");
  }
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) throw new GoogleApiError("not_configured");

  let refreshed: { accessToken: string; expiresAt: string };
  try {
    refreshed = await refreshGoogleAccessToken(
      clientId,
      clientSecret,
      conn.refresh_token,
    );
  } catch (error) {
    if (error instanceof GoogleApiError && error.kind === "invalid_grant") {
      await markConnectionUnlinked(supabase, userId, true);
    }
    throw error;
  }

  // Chỉ ghi token vào kết nối còn bật. Nếu người dùng vừa ngắt liên kết trong
  // lúc đang làm mới thì không ghi gì, và dừng lượt đồng bộ (không dùng token mới).
  const { data: written, error: writeErr } = await supabase
    .from("google_calendar_connections")
    .update({
      access_token: refreshed.accessToken,
      expires_at: refreshed.expiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("enabled", true)
    .select("user_id");
  if (!writeErr && (!written || written.length === 0)) {
    throw new GoogleApiError("disconnected");
  }
  return refreshed.accessToken;
}

async function openSession(
  supabase: Supabase,
  userId: string,
  conn: ConnectionRow,
): Promise<GoogleSession> {
  const expiresAtMs = conn.expires_at ? Date.parse(conn.expires_at) : 0;
  const stillValid =
    Boolean(conn.access_token) && expiresAtMs > Date.now() + 60_000;
  const accessToken = stillValid
    ? (conn.access_token as string)
    : await refreshAndStoreToken(supabase, userId, conn);

  return {
    accessToken,
    refreshedAfterRejection: false,
    refresh: () => refreshAndStoreToken(supabase, userId, conn),
  };
}

// Gọi API; nếu Google trả 401 thì làm mới token đúng một lần rồi gọi lại.
async function callWithSession<T>(
  session: GoogleSession,
  run: (accessToken: string) => Promise<T>,
): Promise<T> {
  try {
    return await run(session.accessToken);
  } catch (error) {
    if (
      error instanceof GoogleApiError &&
      error.kind === "unauthorized" &&
      !session.refreshedAfterRejection
    ) {
      session.refreshedAfterRejection = true;
      session.accessToken = await session.refresh();
      return run(session.accessToken);
    }
    throw error;
  }
}

export type SyncResult = {
  ok: boolean;
  syncedCount: number;
  mode?: "oauth";
  failedCount?: number;
  needsReauth?: boolean;
  error?: string;
};

function describeError(error: unknown): string {
  return error instanceof GoogleApiError ? error.message : SYNC_FAILED_MESSAGE;
}

// Lỗi riêng của từng sự kiện: bỏ qua sự kiện đó và đi tiếp. Các lỗi còn lại
// (mạng, hạn mức, Google lỗi, mất quyền) làm dừng cả lượt đồng bộ.
function isPerEventError(error: unknown): boolean {
  return (
    error instanceof GoogleApiError &&
    (error.kind === "rejected" ||
      error.kind === "conflict" ||
      error.kind === "not_found" ||
      error.kind === "invalid_response")
  );
}

export async function syncTodosWithGoogleCalendar(
  supabase: Supabase,
  userId: string,
  specificTodoId?: string,
): Promise<SyncResult> {
  const { data: conn, error: connErr } = await supabase
    .from("google_calendar_connections")
    .select(CONNECTION_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle<ConnectionRow>();

  // Chưa liên kết (hoặc đã ngắt): không gửi bất kỳ request nào tới Google.
  if (connErr || !conn || !isGoogleLinked(conn)) {
    return { ok: true, syncedCount: 0 };
  }

  let query = supabase
    .from("todos")
    .select(
      "id, title, content, due_at, google_event_id, google_event_link, repeat_rule, reminder_minutes",
    )
    .eq("user_id", userId)
    .not("due_at", "is", null);

  if (specificTodoId) {
    query = query.eq("id", specificTodoId);
  }

  const { data: scheduledTodos, error: todosErr } = await query;
  if (todosErr || !scheduledTodos) {
    return {
      ok: false,
      syncedCount: 0,
      error: "Không thể tải các lịch cần đồng bộ.",
    };
  }

  let syncedCount = 0;
  let failedCount = 0;
  let lastError: string | undefined;

  try {
    const session = await openSession(supabase, userId, conn);

    for (const todo of scheduledTodos) {
      // Todo không có ngày giờ hợp lệ thì không tạo sự kiện.
      if (!todo.due_at || Number.isNaN(Date.parse(todo.due_at))) continue;
      try {
        const event = await callWithSession(session, (token) =>
          upsertGoogleCalendarEvent(token, {
            id: todo.id,
            title: todo.title,
            due_at: todo.due_at as string,
            content: todo.content,
            reminder_minutes: todo.reminder_minutes,
            google_event_id: todo.google_event_id,
            repeat_rule: todo.repeat_rule as RepeatRule | null | undefined,
          }),
        );

        // Chỉ ghi liên kết sự kiện; không đụng tới các cột khác của Todo.
        if (
          event.eventId !== todo.google_event_id ||
          event.htmlLink !== todo.google_event_link
        ) {
          const { error: linkErr } = await supabase
            .from("todos")
            .update({
              google_event_id: event.eventId,
              google_event_link: event.htmlLink,
            })
            .eq("id", todo.id)
            .eq("user_id", userId);
          if (linkErr) {
            failedCount += 1;
            lastError = "Đã đồng bộ nhưng chưa lưu được liên kết sự kiện.";
            continue;
          }
        }
        syncedCount += 1;
      } catch (error) {
        if (!isPerEventError(error)) throw error;
        logGoogleError("đồng bộ sự kiện", error);
        failedCount += 1;
        lastError = describeError(error);
      }
    }
  } catch (error) {
    logGoogleError("đồng bộ", error);
    return {
      ok: false,
      syncedCount,
      failedCount: failedCount || undefined,
      needsReauth:
        error instanceof GoogleApiError && error.kind === "invalid_grant"
          ? true
          : undefined,
      error: describeError(error),
    };
  }

  if (failedCount > 0) {
    return {
      ok: false,
      syncedCount,
      failedCount,
      error: lastError ?? SYNC_FAILED_MESSAGE,
    };
  }
  return { ok: true, syncedCount, mode: "oauth" };
}

// Xoá sự kiện Google của một Todo đã bị xoá / bỏ ngày giờ. Không bao giờ ném lỗi:
// thao tác của người dùng không bị chặn, kết quả cho biết có xoá được hay không.
export async function removeTodoFromGoogleCalendarIfLinked(
  supabase: Supabase,
  userId: string,
  eventId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!eventId) return { ok: true };
  try {
    const { data: conn } = await supabase
      .from("google_calendar_connections")
      .select(CONNECTION_COLUMNS)
      .eq("user_id", userId)
      .maybeSingle<ConnectionRow>();

    if (!conn || !isGoogleLinked(conn)) return { ok: true };

    const session = await openSession(supabase, userId, conn);
    await callWithSession(session, (token) =>
      deleteGoogleCalendarEvent(token, eventId),
    );
    return { ok: true };
  } catch (error) {
    logGoogleError("xoá sự kiện", error);
    return { ok: false, error: describeError(error) };
  }
}

// Ngắt liên kết: xoá thông tin xác thực đã lưu trước (để không còn đồng bộ được
// nữa), rồi thu hồi token ở Google (best effort). Giữ nguyên sự kiện đã tạo trên
// Google Calendar và không đụng tới dữ liệu Todo.
export async function disconnectGoogleCalendarForUser(
  supabase: Supabase,
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: conn } = await supabase
    .from("google_calendar_connections")
    .select("access_token, refresh_token")
    .eq("user_id", userId)
    .maybeSingle<{ access_token: string | null; refresh_token: string | null }>();

  const { error } = await supabase
    .from("google_calendar_connections")
    .update({
      enabled: false,
      google_email: null,
      access_token: null,
      refresh_token: null,
      expires_at: null,
      needs_reauth: false,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  if (error) {
    return { ok: false, error: "Không thể ngắt liên kết Google Calendar." };
  }

  const token = conn?.refresh_token ?? conn?.access_token;
  if (token) await revokeGoogleToken(token);
  return { ok: true };
}
