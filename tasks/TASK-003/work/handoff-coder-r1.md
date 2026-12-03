# Bàn giao coder — TASK-003 — vòng 1

## Hạng mục
Hoàn thiện liên kết Google Calendar, nhắc nhở theo Todo, test (hạng mục 1 trong plan.md). Giữ và hoàn thiện bản có sẵn, gỡ hẳn chế độ demo.

## Đã làm
Đường dẫn tính từ `todo-app/`.

| File | Thay đổi | Lý do |
|---|---|---|
| `lib/google-calendar.ts` | Viết lại phần thân, giữ cấu trúc cũ. Gồm: lớp `GoogleApiError` (thông báo cố định, không chứa token); `googleRequest` có timeout 10s (`AbortSignal.timeout`), tối đa 3 lần gọi, backoff 0,5s/1s, tôn trọng `Retry-After` (chặn ở 5s), thử lại với 429, 5xx, 403 rateLimit, lỗi mạng, timeout. Làm mới token: `invalid_grant` hoặc thiếu refresh token thì xoá token, `enabled=false`, `needs_reauth=true`; lỗi tạm thời thì không ngắt. Gặp 401 thì làm mới đúng một lần rồi gọi lại. PATCH gặp 404/410 thì tạo sự kiện mới. POST kèm id suy ra từ UUID Todo, gặp 409 thì PATCH nên không trùng. Xoá sự kiện báo lỗi thật (404/410 coi như đã xoá). Mô tả sự kiện lấy từ nội dung Todo dạng văn bản thuần. `summary` bằng đúng tiêu đề Todo. `reminders` theo ánh xạ nhắc nhở. `isGoogleLinked` loại dòng `mode='demo'`. `syncTodosWithGoogleCalendar` bỏ nhánh demo, chỉ ghi `google_event_id` và `google_event_link` khi có đổi, lỗi từng sự kiện thì đi tiếp, lỗi mạng/hạn mức/mất quyền thì dừng cả lượt. Thêm `revokeGoogleToken` và `disconnectGoogleCalendarForUser`. `exchangeGoogleCode` trả thêm `scopes`. | AC-02 đến AC-06 |
| `lib/reminders.ts` (mới) | 7 lựa chọn nhắc nhở và nhãn tiếng Việt, `validateReminderMinutes`, `toGoogleReminders`. | Quyết định 2, AC-04 |
| `lib/google-calendar-popup.ts` (mới) | Trang HTML của popup, thoát HTML cho mọi chuỗi, không chứa token. | Callback cũ chèn email thô vào HTML |
| `app/api/google-calendar/connect/route.ts` | Chưa cấu hình thì trả lỗi rõ ràng (bỏ câu nhắc "chế độ xem trước"), không đặt cookie, không chuyển hướng. | AC-02 |
| `app/api/google-calendar/callback/route.ts` | Kiểm tra state trước mọi việc (so sánh `timingSafeEqual`), cookie state xoá trong mọi phản hồi. Từ chối (`access_denied`) và lỗi khác dùng thông báo cố định. Kiểm tra token có scope `calendar.events` và có refresh token, nếu không thì thu hồi token vừa cấp và không lưu. Upsert một dòng theo `user_id` kèm `needs_reauth=false`. Lưu lỗi thì thu hồi token. Đồng bộ lỗi thì vẫn báo đã liên kết kèm cảnh báo. | AC-02, AC-06, AC-07 |
| `app/actions.ts` | Bỏ `enableDemoGoogleCalendar`. `disconnectGoogleCalendar` gọi hàm trong lib. `addTodo` và `updateTodoDetails` nhận `reminder_minutes`; bản cập nhật chỉ ghi khi form có trường này. `updateTodoDetails` trả `{ok:true, warning}` khi đồng bộ lỗi. `updateTodoTitle` cập nhật sự kiện. `deleteTodo` xoá sự kiện (lấy `google_event_id` từ `.select("id, google_event_id")` của chính lệnh xoá). `syncGoogleCalendarNow` làm mới trang khi lỗi. | Quyết định 2, 3; AC-03 đến AC-06 |
| `app/google-calendar-modals.tsx` | Bỏ nút và luồng xem trước. Nhãn đổi thành "Liên kết Google Calendar". Có thông báo `needsReauth`. Phát hiện đóng popup mà chưa có kết quả thì báo huỷ và toggle vẫn tắt. Huỷ modal thì đóng popup. Khi chưa cấu hình thì hiện thông báo và không có nút tiếp tục. | AC-01, AC-02 |
| `app/page.tsx` | Chỉ select `enabled, mode, google_email, needs_reauth` (không có token). `enabled` chỉ đúng khi `mode==='oauth'`. Có fallback nếu DB chưa chạy migration. Select thêm `reminder_minutes`. | AC-01, AC-06 |
| `lib/todo-views.ts`, `app/todo-workspace.tsx` | Bỏ `mode` khỏi `GoogleCalendarConnectionInfo`, thêm `needsReauth`. `TodoRecord` thêm `reminder_minutes`. | Gỡ demo |
| `app/reminder-select.tsx` (mới), `app/todo-form.tsx`, `app/todo-detail-modal.tsx` | Ô chọn "Nhắc nhở (Google Calendar)" ở form tạo và màn chi tiết. Màn chi tiết chỉ gửi trường khi người dùng đổi, và hiển thị giá trị ngoài danh sách. Bỏ chữ "xem trước". Hiện `warning` khi đồng bộ lỗi. | Quyết định 2 |
| `supabase/migrations/20260107000000_todos_reminder_and_google_cleanup.sql` (mới) | Thêm cột `todos.reminder_minutes integer` kèm `grant update (reminder_minutes)`. Thêm cột `google_calendar_connections.needs_reauth`. Vô hiệu hoá dòng kết nối `mode='demo'` (xoá token, `enabled=false`, `mode='oauth'`). Đặt `google_event_id` kiểu `demo-%` về null. Chạy lại an toàn. | Quyết định 1, 2 |
| `lib/repeat.ts` | Sửa 2 kiểu type-predicate (dòng 139, 169). | Lỗi có từ commit gốc: `next build` fail ở bước TypeScript. Cần để build thành công theo AC-08. Hành vi không đổi. |
| `tests/todo-workspace.test.tsx` | Xem mục "Test đã sửa, đã gỡ" bên dưới. | |
| `tests/helpers/fake-supabase.ts` (mới) | Supabase giả trong bộ nhớ và mock fetch. | AC-08 |
| `tests/reminders.test.ts`, `tests/google-calendar-event.test.ts`, `tests/google-calendar-sync.test.ts`, `tests/google-calendar-routes.test.ts`, `tests/google-calendar-actions.test.ts` (mới) | Test mới. | AC-08 |

Test đã sửa, đã gỡ:
- `tests/todo-workspace.test.tsx`:
  - Gỡ mock `enableDemoGoogleCalendar` và test "vào Cài đặt => bật toggle ... liên kết thành công". Test này bấm nút "Liên kết chế độ xem trước", tức là test của chế độ demo.
  - Thay bằng 14 test: trạng thái toggle, bật toggle và popup, thành công, từ chối, đóng popup, origin lạ, popup bị chặn, chưa cấu hình, tắt, tắt thất bại, `needsReauth`, và 3 test nhắc nhở.
  - Tên mới của switch là "Liên kết Google Calendar" (AC-01 ghi đúng tên này).
  - Các test khác trong file giữ nguyên.
- `tests/google-calendar.test.ts`: không sửa dòng nào. Test cũ vẫn pass, kể cả assert `mode: "oauth"` và `update` đúng 2 trường.
- `buildCalendarEventPayload` vẫn nhận `is_done?` (không dùng) để test cũ không lỗi kiểu.

## Đối chiếu tiêu chí nghiệm thu

| AC | Đáp ứng ở | Test kiểm chứng |
|---|---|---|
| AC-01 | `google-calendar-modals.tsx` (`SettingsModal`, `role="switch"` theo `googleConnection.enabled`); `app/page.tsx:72-110` lấy trạng thái từ server mỗi lần tải, nên tải lại không lệch | workspace: "hiển thị mục ...", "đã liên kết thì toggle bật", "quyền bị thu hồi" |
| AC-02 | `connect/route.ts` (scope, offline, state, cookie httpOnly, lỗi chưa cấu hình); `callback/route.ts:26-130`; modal (`popupRef`, theo dõi đóng popup); `isGoogleLinked` (`lib/google-calendar.ts:541`). Scope `userinfo.email` được giữ vì dùng để hiện tài khoản đang liên kết trong Cài đặt. Calendar chỉ cần `calendar.events`. | routes: connect (4 test), callback (thành công, bật nhiều lần, từ chối, thiếu scope, thiếu refresh token, lưu lỗi); workspace: popup, đóng popup, chưa cấu hình |
| AC-03 | `buildCalendarEventPayload` (`lib/google-calendar.ts:399`); `upsertGoogleCalendarEvent` (`:472`); `googleEventIdForTodo` (`:437`); `syncTodosWithGoogleCalendar` (`:677`) | event: "ánh xạ", "PATCH 404/410", "409", "id suy ra"; sync: "đồng bộ lặp", "Todo không có due_at", "chỉ ghi google_event_id/link" |
| AC-04 | `lib/reminders.ts` (`toGoogleReminders`); `reminders` trong payload; ô chọn ở form và chi tiết; `actions.ts` (`validateReminderMinutes`, chỉ ghi khi có trường) | `reminders.test.ts`; event: "nhắc nhở độc lập", "không ánh xạ được"; actions: các test nhắc nhở (giữ nguyên giá trị 50000 trong Todo) |
| AC-05 | `disconnectGoogleCalendarForUser` (`:820`): xoá token trước, rồi thu hồi best effort. Không động tới Todo hay sự kiện Google. Sync kiểm tra `enabled` mỗi lần nên sau khi ngắt không còn request nào. | sync: nhóm "disconnect" (4 test); actions: `disconnectGoogleCalendar` (4 test); workspace: tắt toggle |
| AC-06 | `GoogleApiError`, `googleRequest` (`:205`), `refreshAndStoreToken` (`:574`), `callWithSession`; `page.tsx` không select token; trang popup chỉ có email; log chỉ ghi loại lỗi và mã HTTP | sync: nhóm "refresh token" (7 test), nhóm "lỗi API" (5 test); event: nhóm "thử lại, timeout" (10 test, gồm kiểm tra không lộ token) |
| AC-07 | Không có file `"use client"` nào import Supabase (đã grep). Không `service_role`, không `auth-helpers`. Callback kiểm state bằng `timingSafeEqual` và xoá cookie. Không đăng nhập bằng OAuth. Không đọc hay ghi `.env*`. | routes: "state không hợp lệ" (4 trường hợp), "chưa đăng nhập", "email chứa HTML" |
| AC-08 | 5 file test mới và workspace; toàn bộ mock fetch và Supabase giả, không gọi mạng | Xem cột "Test kiểm chứng" của các AC trên. Đã thử phá `isGoogleLinked` (bỏ điều kiện `mode`) thì 3 test fail như dự kiến, rồi khôi phục. |

## Tự kiểm
- AC đáp ứng ở đâu: đạt, xem bảng trên. Phần cần chạy thật trên Google (popup OAuth, hành vi PATCH sự kiện đã huỷ) chưa kiểm chứng được vì không gọi dịch vụ ngoài (R12).
- `git status`: đạt. Chỉ có file trong `todo-app/` ở phạm vi cho phép. Không đụng `README.md`, `.env*`, `app/auth-form.tsx`, `app/auth-page.tsx`, `app/login/`, `app/register/`. Đã kiểm bằng `git status --short | grep` và kết quả rỗng.
- Hành vi mới có test: đạt, 263 test, trong đó có test mới cho mọi mục AC-08.
- Test, lint, build: đạt, xem bảng dưới.
- Code tạm, log debug, TODO: không còn. Chỉ có `console.error` ghi loại lỗi và mã HTTP, không có token.
- Vòng 2 trở đi: không áp dụng.

## Lệnh đã chạy

| Lệnh | Kết quả |
|---|---|
| `npm test` | 16 file, 263 test, tất cả pass (cuối cùng chạy lại sau mọi thay đổi) |
| `npm run lint` | Không lỗi, không cảnh báo |
| `npm run build` (chạy với `env -u GOOGLE_CLIENT_ID`) | Thành công (Compiled, TypeScript xong, 9 trang). Lần chạy đầu fail vì lỗi sẵn có ở `lib/repeat.ts` và kiểu trong test của tôi, đã sửa. |
| `npx tsc --noEmit` | Sạch |

## Bị chặn / Chưa làm được
- `.env.example`: không đọc được (khung chặn). Tôi không đưa biến mới nào vào code. Cần có sẵn `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, và tuỳ chọn `GOOGLE_REDIRECT_URI`, đều là biến đã có trong code gốc. Doc-editor hoặc agent tổng cần kiểm tra file này có đủ ba biến chưa.
- Migration `20260107...` phải được chạy thì tính năng mới hoạt động (cột `reminder_minutes`, `needs_reauth`). Nếu chưa chạy: `page.tsx` có fallback, nhưng đồng bộ và lưu kết nối sẽ báo lỗi. Tôi không chạy migration lên Supabase thật.
- Chưa kiểm chứng với Google thật (R12).

## Câu hỏi
1. Tiêu đề sự kiện cũ có tiền tố "[Đã xong]" khi Todo đã xong. AC-03 đòi tiêu đề khớp Todo nên tôi bỏ tiền tố. Nếu muốn giữ thì cần sửa AC-03.
2. Commit gốc `deleteTodo` không xoá sự kiện Google, nhưng quyết định 3 ghi "xoá Todo thì xoá sự kiện". Tôi đã thêm bước xoá sự kiện (không làm hỏng thao tác xoá Todo nếu Google lỗi). Tương tự, `updateTodoTitle` trước không cập nhật sự kiện, nay có. Cần xác nhận hiểu đúng ý quyết định 3.

## Phát hiện thêm ngoài phạm vi
- `app/page.tsx` không select `repeat_rule`, nên giao diện không bao giờ nhận quy tắc lặp (sync thì có). Tôi không sửa.
- Quy tắc lặp gửi lên Google theo múi giờ UTC. Với lặp theo thứ trong tuần, ngày có thể lệch so với giờ địa phương khi giờ hẹn gần nửa đêm UTC. Hiện không có múi giờ người dùng ở server.
- `setTodoDone` không đồng bộ lại sự kiện (chỉ vì tiêu đề không còn tiền tố "[Đã xong]" nên không có gì để đồng bộ).
- Khi đồng bộ lỗi ở `addTodo`, người dùng không thấy cảnh báo (form đóng ngay). Todo hiện "Chờ đồng bộ" và có thể bấm "Đồng bộ ngay".
