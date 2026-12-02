# Báo cáo: TASK-003 — Liên kết Google Calendar, nhắc nhở, quên mật khẩu

**Kết quả: ĐẠT** · Điểm: 97/100 · Số vòng: 3/3 · Nhánh: `task/TASK-003` (trong repo `todo-app/`, chưa commit)

## Tóm tắt

App Todo giờ có liên kết Google Calendar hoàn chỉnh trong Cài đặt (bật/tắt, cấp quyền qua popup, đồng bộ Todo có ngày giờ thành sự kiện, làm mới token, thử lại khi lỗi), cài đặt nhắc nhở theo từng Todo, luồng quên mật khẩu qua liên kết email, và nút mắt ẩn/hiện ở mọi ô mật khẩu. Vòng 1 chưa đạt vì một lỗi chặn về bảo mật (chuyển hướng ra ngoài ở `/auth/confirm`); vòng 2 đã sửa, cổng máy PASS và cổng chấm cho 99/100, không còn lỗi chặn.

Vòng 3 mở ngày 2026-11-27 sau khi người dùng chạy với Google thật và gặp lỗi: trang cấp quyền của Google gửi `cross-origin-opener-policy: same-origin`, làm cửa sổ chính báo sai "Bạn đã đóng cửa sổ cấp quyền Google" và popup không gửi được kết quả về. Bản sửa gửi kết quả qua `BroadcastChannel`, bỏ việc đọc `popup.closed`, thêm nút mở lại và Huỷ khi đang chờ. Cổng máy PASS, cổng chấm 97/100.

Bản sửa vòng 3 chưa được ai chạy lại với Google thật: mọi kết luận dựa trên test có mock và đọc code. Bài làm chưa commit.

Phạm vi thực hiện khác file yêu cầu ở hai điểm, đều do người dùng quyết định trong lúc làm (ghi ở `tasks/TASK-003/work/plan.md`):

- **Quên mật khẩu và nút mắt** được gộp vào task này ngày 2026-11-27, dù file yêu cầu (mục 4, dòng 38) ghi "không làm chức năng quên mật khẩu". File yêu cầu chưa được sửa cho khớp.
- **Nhắc nhở theo từng Todo** là tính năng mới được thêm để AC-04 có cái mà ánh xạ, vì Todo trước đó không có trường nhắc nhở.

## Tiêu chí nghiệm thu

AC-01 đến AC-09 lấy từ file yêu cầu. AC-B1 đến AC-B7 là tiêu chí bổ sung cho phần quên mật khẩu và nút mắt, nguyên văn ở `tasks/TASK-003/work/plan.md`.

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC-01 Hiển thị cài đặt | Đạt | `todo-app/app/page.tsx:79-110`, `app/google-calendar-modals.tsx:143-146`; test trong `tests/todo-workspace.test.tsx`. "Tải lại không lệch" kết luận bằng đọc code |
| AC-02 Bật toggle, cấp quyền | Đạt | `app/api/google-calendar/connect/route.ts`, `callback/route.ts`, `lib/google-calendar.ts:26-30`; `tests/google-calendar-routes.test.ts` |
| AC-03 Đồng bộ Todo | Đạt | `lib/google-calendar.ts` (`buildCalendarEventPayload`, upsert theo id, `:746-758`); `tests/google-calendar-event.test.ts`, `tests/google-calendar-sync.test.ts` |
| AC-04 Đồng bộ thông báo | Đạt | `lib/reminders.ts`, `app/actions.ts`; `tests/reminders.test.ts`, `tests/google-calendar-actions.test.ts` |
| AC-05 Tắt toggle, ngắt liên kết | Đạt | `lib/google-calendar.ts:829-859`, `:605-617`; `tests/google-calendar-sync.test.ts:387-426` |
| AC-06 Token và lỗi API | Đạt | `lib/google-calendar.ts:55-71`, `:596-600`; nhóm test refresh token và lỗi API. "Token không tới trình duyệt" kết luận bằng đọc code |
| AC-07 Bảo mật, kiến trúc | Đạt | `app/auth/confirm/route.ts:25-31`; `tasks/TASK-003/work/logs/r1-useclient.txt`; `tests/auth-confirm-route.test.ts` |
| AC-08 Kiểm thử | Đạt | `tasks/TASK-003/work/logs/r2-test.log` (21 file, 319 pass), `r2-build.log`, `r2-lint.log` đều thoát 0 |
| AC-09 Tài liệu | Đạt, trừ `.env.example` chưa kiểm được | `todo-app/README.md` các mục Google Calendar, `:295-310`. Không agent nào đọc được `.env.example` |
| AC-B1 Trang quên mật khẩu | Đạt | `app/login/page.tsx:19-21`, `app/forgot-password/page.tsx:36-57`, `actions.ts:21-47`; `tests/forgot-password-action.test.ts`, `tests/forgot-password-ui.test.tsx` |
| AC-B2 Route xác nhận | Đạt (vòng 1 chưa đạt) | `app/auth/confirm/route.ts:4-13,19-39`; `tests/auth-confirm-route.test.ts:78-98` |
| AC-B3 Đặt mật khẩu mới | Đạt | `app/reset-password/actions.ts`, `app/auth-page.tsx`; `tests/reset-password-action.test.ts` |
| AC-B4 Quy tắc chuyển hướng | Đạt | `lib/supabase/auth-routes.ts`; `tests/auth-routes.test.ts` |
| AC-B5 Nút mắt | Đạt | `app/auth-form.tsx` (`PasswordField`); `tests/password-field.test.tsx`. `:focus-visible` kết luận bằng đọc code |
| AC-B6 Test phần bổ sung | Đạt | `tasks/TASK-003/work/logs/r2-test.log`, `r2-test-verbose.log:224-232, 295-302` |
| AC-B7 README phần bổ sung | Đạt | `todo-app/README.md:149-186` |

| AC-R3-1 Kết quả về khi mất `window.opener` | Đạt | `lib/google-calendar-popup.ts:62-68`, `app/google-calendar-modals.tsx:343-348`; `tests/google-calendar-popup.test.ts:35-55`, `tests/todo-workspace.test.tsx:406-455` |
| AC-R3-2 `popup.closed` giả không báo huỷ | Đạt | `tests/todo-workspace.test.tsx:372-404` |
| AC-R3-3 Mở lại hoặc huỷ khi đang chờ | Đạt | `app/google-calendar-modals.tsx:474-485`; cùng test `:391-403` |
| AC-R3-4 Test đường BroadcastChannel | Đạt | `tests/todo-workspace.test.tsx:457-483`, `tests/google-calendar-popup.test.ts:35-88` |
| AC-R3-5 build, lint, test | Đạt | `tasks/TASK-003/work/logs/r3-build.log`, `r3-lint.log`, `r3-test.log` (22 file, 327 pass) |
| AC-R3-D1..D3 Tài liệu vòng 3 | Đạt | `docs/srs/03-google-calendar.md` (bản 1.1), `todo-app/README.md:209-213,248` |

Nguồn: `tasks/TASK-003/work/review-r3.md`, `tasks/TASK-003/work/test-r3.md`; các AC gốc theo `review-r2.md`, `test-r2.md`.

## Thay đổi

Đường dẫn tính từ `todo-app/`. Tất cả chưa commit.

| File | Loại | Nội dung |
|---|---|---|
| `lib/google-calendar.ts` | code | Thử lại có giới hạn, timeout, làm mới token, mất quyền thì về chưa liên kết, ngắt liên kết có thu hồi token, không tạo sự kiện trùng, gỡ chế độ demo |
| `lib/reminders.ts`, `app/reminder-select.tsx` (mới) | code | Lựa chọn nhắc nhở theo Todo và ánh xạ sang Google |
| `lib/google-calendar-popup.ts` (mới) | code | Trang kết quả của popup cấp quyền, thoát HTML. Vòng 3: gửi kết quả qua cả `postMessage` và `BroadcastChannel` |
| `app/api/google-calendar/connect/route.ts`, `callback/route.ts` | code | Kiểm state, kiểm scope và refresh token, thông báo lỗi cố định |
| `app/actions.ts`, `app/page.tsx`, `app/google-calendar-modals.tsx`, `app/todo-workspace.tsx`, `app/todo-form.tsx`, `app/todo-detail-modal.tsx`, `lib/todo-views.ts` | code | Toggle theo trạng thái thật, nhắc nhở trong form và chi tiết, xoá/đổi tên Todo thì cập nhật sự kiện |
| `lib/repeat.ts` | code | Sửa hai kiểu TypeScript để build qua, hành vi không đổi |
| `supabase/migrations/20260107000000_todos_reminder_and_google_cleanup.sql` (mới) | code | Cột `reminder_minutes`, cột `needs_reauth`, dọn dữ liệu demo cũ |
| `app/forgot-password/`, `app/reset-password/`, `app/auth/confirm/route.ts` (mới) | code | Luồng quên mật khẩu |
| `app/auth-form.tsx`, `app/auth-page.tsx`, `app/login/page.tsx`, `app/icons.tsx`, `lib/supabase/auth-routes.ts` | code | Nút mắt, liên kết "Quên mật khẩu?", quy tắc chuyển hướng |
| `tests/` (10 file mới, 3 file sửa, 1 helper mới) | test | Từ 20 file trước task lên 22 file, 327 test; Google và Supabase đều mock |
| `README.md` | tài liệu | Mục Google Calendar, Quên mật khẩu, biến môi trường, migration, chạy test với mock |
| `../docs/srs/03-google-calendar.md` | tài liệu | Vòng 3: bản 1.1, luồng popup mới và giới hạn đã biết |

## Kết quả kiểm tra

| Lệnh | Kết quả | Log |
|---|---|---|
| build | pass | `tasks/TASK-003/work/logs/r3-build.log` |
| test | 327/327 | `tasks/TASK-003/work/logs/r3-test.log` |
| lint | pass | `tasks/TASK-003/work/logs/r3-lint.log` |
| build, test với 6 biến Supabase và Google đặt rỗng | pass, 319/319 ở vòng 2; không chạy lại ở vòng 3 | `tasks/TASK-003/work/logs/r2-extra-*` |
| cài đặt (`npm install`) | không chạy, `node_modules` đã có; `package.json` và `package-lock.json` không đổi | `tasks/TASK-003/work/test-r2.md` |
| kiểm tra tài liệu | không có | |

## Điểm chấm

| Tiêu chí | Điểm | Ghi chú |
|---|---|---|
| C1 Đúng yêu cầu | 30/30 | |
| C2 Đúng phạm vi | 15/15 | |
| C3 Chất lượng code | 20/20 | |
| C4 Test | 17/20 | Test "tin nhắn từ origin khác bị bỏ qua" không còn kiểm được việc lọc origin (`tests/todo-workspace.test.tsx:496-510`); một test kiểm chi tiết cài đặt (`tests/google-calendar-sync.test.ts:428-450`) |
| C5 Tài liệu | 10/10 | |
| C6 Bàn giao | 5/5 | |

## Diễn biến các vòng

| Vòng | Cổng máy | Điểm | Lý do chưa đạt |
|---|---|---|---|
| 1 | PASS (304/304) | 85/100 | Lỗi chặn B1, B6: `/auth/confirm` chuyển hướng được ra trang ngoài qua tham số `next` có ký tự tab hoặc xuống dòng |
| 2 | PASS (319/319) | 99/100 | Đạt |
| 3 | PASS (327/327) | 97/100 | Đạt. Mở lại để sửa lỗi popup khi chạy với Google thật |

Ở vòng 2, một test cũ ("next là đường dẫn nội bộ khác: được giữ") bị xoá vì hành vi đó đã bị loại bỏ có chủ đích khi bỏ tham số `next`. `reviewer` đánh giá đây là thay đổi hành vi chính đáng, không phải né test (`tasks/TASK-003/work/review-r2.md`, mục "Về R6").

## Còn tồn và câu hỏi cần bạn quyết

- **`todo-app/.env.example` chưa ai xem được** vì khung chặn đọc mọi file `.env.*`. Bạn mở file và kiểm có đủ ba tên biến `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (để trống giá trị).
- **Tiền tố "[Đã xong]" trên tiêu đề sự kiện đã bị bỏ** để khớp AC-03, dù hôm 26/11 bạn chọn "giữ hành vi hiện tại". Muốn có lại thì cần đổi AC-03.
- **Token Google lưu dạng văn bản thuần** trong bảng `google_calendar_connections`, và chủ tài khoản đọc được token của chính mình qua REST của Supabase. Thiết kế này có từ trước task. Bạn quyết có cần thu hồi quyền `select` trên các cột token hay không; nếu có thì mở task mới.
- **Liên kết đặt lại mật khẩu tạo một phiên đăng nhập đầy đủ:** ai mở được email thì vào được app mà chưa cần đặt mật khẩu mới. Đây là cách Supabase hoạt động; bạn cần chấp nhận điều này.
- **Mẫu email mặc định của Supabase không chạy với app:** route chỉ nhận `token_hash`, không nhận `code`. Phải sửa mẫu "Reset Password" theo README, nếu không người dùng bấm liên kết sẽ gặp lỗi "liên kết không hợp lệ".
- **Một mục "phải sửa" của `reviewer` chưa làm vì đã hết 3 vòng** (không chặn): test ở `tests/todo-workspace.test.tsx:496-510` không còn kiểm được việc lọc origin của `postMessage`. Code vẫn lọc origin (`app/google-calendar-modals.tsx:337`), chỉ là không test nào bắt được nếu dòng đó bị xoá. Cần task mới hoặc bạn cho phép thêm một vòng.
- **Hai mục "nên sửa" chưa làm:** `tests/google-calendar-sync.test.ts:428-450` (kiểm chi tiết cài đặt), `tests/google-calendar-popup.test.ts:93` (assert không kiểm được gì).
- **Bấm "Mở lại cửa sổ cấp quyền Google" mở thêm một popup mới**, không đưa popup cũ lên. Nếu sau đó bạn hoàn tất ở popup cũ, nó báo "Phiên xác thực Google không hợp lệ hoặc đã hết hạn"; làm lại ở popup mới hoặc tải lại trang. SRS chưa ghi trường hợp này.
- **Trình duyệt không có `BroadcastChannel`** thì kết quả không về cửa sổ chính; tải lại trang để thấy trạng thái.
- **Chưa kiểm chứng với dịch vụ thật** cho bản sửa vòng 3 (kết quả về qua `BroadcastChannel`, popup có tự đóng không), đồng bộ, thu hồi token, và luồng email của Supabase.

## Phát hiện thêm ngoài phạm vi

- `app/page.tsx` không select `repeat_rule`, nên giao diện không nhận được quy tắc lặp của Todo (phần đồng bộ thì có).
- Quy tắc lặp gửi lên Google theo múi giờ UTC; lặp theo thứ trong tuần có thể lệch ngày khi giờ hẹn gần nửa đêm UTC.
- Khi đồng bộ lỗi lúc tạo Todo, người dùng không thấy cảnh báo; Todo hiện "Chờ đồng bộ" và có nút "Đồng bộ ngay".
- `refreshAndStoreToken` bỏ qua lỗi DB khi ghi token mới; lần sau sẽ làm mới lại nên không mất dữ liệu.
- Repo ngoài `Agent-project` cũng đang theo dõi các file của `todo-app/`, nên `git status` ở thư mục gốc hiện rất nhiều thay đổi dù repo `todo-app/` có lịch sử riêng.

## Việc tiếp theo của bạn

1. Xem bài làm: `git -C todo-app status --short` và `git -C todo-app diff f5c694e`. File mới chưa theo dõi nên không hiện trong diff; mở trực tiếp.
2. Chạy migration `todo-app/supabase/migrations/20260107000000_todos_reminder_and_google_cleanup.sql` trong SQL Editor của Supabase. Chưa chạy thì nhắc nhở và lưu kết nối sẽ báo lỗi.
3. Trong Supabase Dashboard: đặt Site URL đúng miền app, thêm Redirect URL `<miền>/auth/confirm`, và sửa mẫu email "Reset Password" theo mục "Quên mật khẩu" của `todo-app/README.md`.
4. Trong Google Cloud Console: tạo OAuth Client, khai báo redirect URI `<miền>/api/google-calendar/callback`, rồi điền ba biến Google vào `.env.local`.
5. `npm run dev` trong `todo-app/` và thử tay: quên mật khẩu, nút mắt, bật/tắt liên kết, tạo Todo có ngày giờ và nhắc nhở.
6. Ưng thì commit trên nhánh `task/TASK-003`: `git -C todo-app add -A && git -C todo-app commit -m "feat: Google Calendar, nhắc nhở, quên mật khẩu"`, rồi merge vào `main`.
