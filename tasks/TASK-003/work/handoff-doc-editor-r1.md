# Bàn giao doc-editor — TASK-003 — vòng 1

## Hạng mục
Hạng mục 2: README của app (`todo-app/README.md`). Đáp ứng AC-09 (file yêu cầu) và AC-B7 (plan.md). Viết theo code thật, đối chiếu thêm hai bản bàn giao của coder.

## Đã làm
Số dòng là của README sau khi sửa.

| File | Thay đổi | Đối chiếu với code ở |
|---|---|---|
| `todo-app/README.md` (dòng 5-20) | Danh sách tính năng: thêm "Quên mật khẩu?", `/forgot-password`, `/reset-password`, nút mắt, ô nhắc nhở, nút "Cài đặt". Đoạn chuyển hướng: thêm `/forgot-password`, `/reset-password`, `/auth/confirm` | `lib/supabase/auth-routes.ts` (AUTH_PAGES, CONFIRM_ROUTE); `app/login/page.tsx:20`; `app/todo-workspace.tsx:328` |
| dòng 37-72 (Biến môi trường) | Thêm `GOOGLE_REDIRECT_URI` (tuỳ chọn). Ghi rõ `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` cần cho Google Calendar. Bỏ chữ "tuỳ chọn... bật đồng bộ thật". Khối "File `.env.example` cần có các dòng sau" chỉ có tên biến, giá trị là chỗ giữ chỗ | `lib/google-calendar.ts:100-122` (`hasGoogleOAuthEnv`, `getGoogleOAuthConfig`, mặc định redirect `<origin>/api/google-calendar/callback`) |
| dòng 75-109 (Migration) | "năm" thành "bảy" file. Thêm `20260106...` (README cũ thiếu) và `20260107000000_todos_reminder_and_google_cleanup.sql`. Mô tả file 4, 5, 6, 7 | `supabase/migrations/` (7 file, đúng tên); header từng file; file 07: cột `reminder_minutes`, `needs_reauth`, dọn `mode='demo'` và `demo-%` |
| dòng 128-134 (Chạy test với mock) | Mục mới: `npm test` = `vitest run`, không cần mạng, không cần `.env.local`, Supabase và Google đều mock; liệt kê file test | `package.json:10`; `tests/helpers/fake-supabase.ts` và các file test (đã Glob, tồn tại) |
| dòng 136-147 (Đăng ký và xác nhận email) | Sửa câu "App không có route riêng để xử lý liên kết xác nhận" cho đúng: không có route cho xác nhận đăng ký, `/auth/confirm` chỉ cho đặt lại mật khẩu | `app/auth/confirm/route.ts` |
| dòng 149-195 (mục mới "Quên mật khẩu") | Luồng 4 bước; quy tắc route `/auth/confirm`; cấu hình Supabase (Redirect URLs, mẫu email "Reset Password"); hệ quả của mẫu mặc định `{{ .ConfirmationURL }}`; nút ẩn/hiện mật khẩu | `app/forgot-password/actions.ts:7,31,46`; `app/auth/confirm/route.ts:4-52`; `app/reset-password/actions.ts:7-57`; `app/forgot-password/page.tsx:11-14`; `app/auth-form.tsx:16-62` |
| dòng 197-309 (mục mới "Liên kết Google Calendar") | Bật/tắt; cấu hình Google Cloud Console; luồng connect/callback, state, scope; quy tắc đồng bộ; bảng nhắc nhở; token, lỗi, giới hạn request | `app/google-calendar-modals.tsx:46-65,133-186,252-257,356-379,431-477`; `app/api/google-calendar/connect/route.ts`, `callback/route.ts`; `lib/google-calendar.ts` (scope :26-30, timeout/retry :36-41,:205, payload :399-432, id sự kiện :437, upsert :472, token :574, sync :677, xoá :791, ngắt :820); `lib/reminders.ts`; `app/actions.ts` (:257-280, :282-400, :402-420) |
| dòng 311-322 (Deploy Vercel) | Thêm biến Google, thêm Redirect URL `/auth/confirm` và mẫu email, thêm Authorized redirect URI của Google | cùng các mục trên |
| dòng 324-342 (Cấu trúc chính) | Thêm các đường dẫn mới; dòng migration chuyển sang "bảy file" | Glob các đường dẫn đều tồn tại |

README không còn câu nào nói app có "chế độ demo/xem trước". Từ "demo" chỉ còn ở dòng 107, mô tả việc migration 07 dọn dữ liệu demo cũ (đúng với file SQL). Cần thì bỏ dòng này.

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở |
|---|---|
| AC-09 dòng 1: cách bật/tắt liên kết | README "Bật và tắt liên kết" (dòng 201-223). Tắt: xoá token, thu hồi ở Google, dừng đồng bộ, giữ nguyên sự kiện |
| AC-09 dòng 2: luồng cấp quyền và callback | README "Cấu hình Google Cloud Console" (225-234) và "Luồng cấp quyền và callback" (236-256): route, state, scope và lý do, token chỉ ở server |
| AC-09 dòng 3: quy tắc đồng bộ Todo và thông báo | README "Quy tắc đồng bộ Todo" (258-279), "Quy tắc nhắc nhở" (281-299), "Token hết hạn, mất quyền, lỗi và giới hạn request" (300-309) |
| AC-09 dòng 4: cấu hình `.env.example` | README dòng 37-66. Không đọc được file thật nên viết theo hướng "cần có các dòng sau" |
| AC-09 dòng 5: không secret, không URL/key Supabase thật | Toàn README chỉ dùng chỗ giữ chỗ (`<miền-của-bạn>`, `<OAuth Client ID của bạn>`...). Chỉ có `localhost:3000` |
| AC-09 dòng 6: cách chạy test với mock | README "Chạy test với mock" (128-134) |
| AC-B7: luồng quên mật khẩu | README "Quên mật khẩu" (149-166) |
| AC-B7: Redirect URL và mẫu email "Reset Password" đúng route | README "Cấu hình bắt buộc trong Supabase Dashboard" (167-186), kèm hệ quả của mẫu mặc định (dòng 184) |
| AC-B7: nút ẩn/hiện mật khẩu | README "Nút ẩn/hiện mật khẩu" (188-195) và dòng 8-9 |

## Xử lý danh sách cần sửa (từ vòng 2)
Không áp dụng (vòng 1).

## Tự kiểm
- Mỗi AC đáp ứng ở đâu: đạt, xem bảng trên.
- Mỗi câu hành vi đã đối chiếu code: đạt. Đã đọc `lib/google-calendar.ts`, `lib/reminders.ts`, `lib/repeat.ts` (RRULE), `app/actions.ts`, hai route Google, `app/auth/confirm/route.ts`, hai file actions của quên/đặt lại mật khẩu, `app/auth-form.tsx`, `app/google-calendar-modals.tsx`, `lib/supabase/auth-routes.ts`, migration 04 đến 07. Hai điểm lấy từ lời kể của coder, không tự kiểm được (xem Câu hỏi): biến mẫu `{{ .RedirectTo }}` của Supabase và việc Redirect URL khớp phần `?next=`.
- Ví dụ lệnh, tên hàm, đường dẫn có thật: đạt. `npm test` = `vitest run`; các file test, migration, route, component đều tồn tại (Glob). Tên hàm `requestPasswordReset`, `updatePassword`, `disconnectGoogleCalendar`, `syncGoogleCalendarNow`, `PasswordField` có trong code.
- Liên kết nội bộ: đạt. README không có liên kết Markdown nội bộ, chỉ tham chiếu tên mục ("Quên mật khẩu", "Liên kết Google Calendar", "Chạy test với mock", "Biến môi trường", "Đăng ký và xác nhận email", "Tạo bảng `todos`") và các tên này có thật.
- Đã tìm hết các chỗ khác nhắc cùng thông tin: đạt. README là tài liệu duy nhất theo `PROJECT.md`. Trong README đã sửa: mục biến môi trường, migration (hai chỗ), Vercel, cấu trúc chính, câu "không có route xác nhận". Grep "demo|xem trước" chỉ còn dòng 107.
- `git status` chỉ có file trong phạm vi: đạt về phía tôi. Tôi chỉ ghi `todo-app/README.md` và file bàn giao này. Không chạy `git status` toàn repo vì working tree còn nhiều file của coder.
- Vòng 2: không áp dụng.

## Bị chặn / Chưa làm được
- `.env.example`: không đọc được (khung chặn), nên README không khẳng định file đã có ba biến Google. README ghi "cần có các dòng sau (thêm vào nếu thiếu)". Agent tổng hoặc người dùng cần kiểm tra file này có đủ `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`. Git status ban đầu cho thấy `todo-app/.env.example` đã bị sửa (`M`), nhưng tôi không biết sửa gì.
- Chưa ai chạy với Google hay Supabase thật. README nói rõ ở cuối mục Quên mật khẩu (dòng 186) và cuối mục Google Calendar (dòng 309).

## Câu hỏi
1. Mẫu email dùng `{{ .RedirectTo }}` và `{{ .TokenHash }}`, `{{ .SiteURL }}`: tôi chép theo "thông tin cho doc-editor" của coder, chưa kiểm với Supabase thật. Lời khuyên dùng ký tự đại diện cho Redirect URL (`/auth/confirm**`) cũng là từ coder (ghi `/**`) và tôi viết thành "nếu không khớp thì thêm". Cần ai đó thử với Supabase thật trước khi tin hẳn.
2. Câu "bật Google Calendar API, thêm tài khoản vào người dùng thử khi màn hình đồng ý ở chế độ thử nghiệm" là kiến thức chung về Google Cloud Console, không từ code. Giữ hay bỏ?

## Phát hiện thêm ngoài phạm vi
- README cũ không nhắc tab, lịch, ghi chú, ảnh đính kèm, quy tắc lặp. Tôi chỉ thêm một câu về lặp trong phần đồng bộ, không viết lại phần giới thiệu (R3).
- Token Google lưu dạng văn bản thuần trong cột `access_token`, `refresh_token` của bảng `google_calendar_connections` (không mã hoá cột). README chỉ nói "lưu ở phía server, không gửi cho trình duyệt", không nói là mã hoá. Có thể cân nhắc về bảo mật.
- Quy tắc lặp gửi lên Google theo UTC, có thể lệch ngày theo giờ địa phương khi giờ hẹn gần nửa đêm UTC (từ bản bàn giao coder). README không nêu chi tiết này.
- `app/page.tsx` không select `repeat_rule` (từ bản bàn giao coder); sync thì có. README chỉ nói đồng bộ có kèm quy tắc lặp.
- `/reset-password` khi chưa đăng nhập bị chuyển về `/login`, không phải `/forgot-password` (coder đã nêu). README ghi "bị chuyển đi".
- `tasks/TASK-003/request.md` dòng 3 ghi mã task là TASK-002. Không sửa vì `requests/` là file cấm (R4).
