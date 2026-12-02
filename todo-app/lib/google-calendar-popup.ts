// Trang HTML nhỏ do route connect/callback trả về trong cửa sổ popup. Không phụ
// thuộc server nên kiểm thử trực tiếp được. Không bao giờ chứa token.

// Kênh BroadcastChannel cùng origin để trang popup báo kết quả về cửa sổ chính
// khi window.opener bị mất (Google trả COOP same-origin làm popup tách nhóm).
export const GOOGLE_CALENDAR_CHANNEL = "todo-note-google-calendar";

export type PopupPayload = {
  ok: boolean;
  email?: string | null;
  syncedCount?: number;
  error?: string | null;
  warning?: string | null;
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderPopupHtml(payload: PopupPayload): string {
  const message = {
    type: payload.ok ? "google-calendar-connected" : "google-calendar-error",
    email: payload.email ?? null,
    syncedCount: payload.syncedCount ?? 0,
    error: payload.error ?? null,
    warning: payload.warning ?? null,
  };
  // Thoát "<" để chuỗi JSON không thể đóng thẻ <script>.
  const serialized = JSON.stringify(message)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  const title = payload.ok
    ? "Liên kết Google Calendar thành công"
    : "Không thể liên kết Google Calendar";
  const body = payload.ok
    ? `Đã liên kết${payload.email ? ` (${payload.email})` : ""} và đồng bộ ${payload.syncedCount ?? 0} lịch có ngày giờ.${payload.warning ? ` ${payload.warning}` : ""}`
    : (payload.error ?? "Đã xảy ra lỗi khi liên kết.");

  return `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
<body style="font-family:system-ui,sans-serif;padding:28px;color:#0f172a;text-align:center;">
  <h1 style="font-size:18px;margin-bottom:8px;">${escapeHtml(title)}</h1>
  <p style="font-size:14px;color:#475569;margin-bottom:16px;">${escapeHtml(body)}</p>
  <p style="font-size:13px;color:#64748b;margin-bottom:16px;">Bạn có thể đóng cửa sổ này và quay lại Todo Note.</p>
  <a href="/" style="display:inline-block;padding:8px 16px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;">Quay lại Todo Note</a>
  <script>
    (function () {
      var data = ${serialized};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(data, window.location.origin);
        }
      } catch (e) {}
      try {
        if (typeof BroadcastChannel === "function") {
          var channel = new BroadcastChannel(${JSON.stringify(GOOGLE_CALENDAR_CHANNEL)});
          channel.postMessage(data);
          setTimeout(function () { channel.close(); }, 1000);
        }
      } catch (e) {}
      try { window.close(); } catch (e) {}
    })();
  </script>
</body>
</html>`;
}
