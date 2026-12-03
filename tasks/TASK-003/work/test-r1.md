# Cổng máy — TASK-003 — vòng 1

VERDICT: PASS

Phạm vi PASS: các lệnh trong PROJECT.md đều thoát 0 và không có dấu hiệu né test. Đây chưa phải xác nhận mọi AC đã đạt. Nhiều AC cần Google/Supabase thật hoặc đọc code, xem bảng đối chiếu bên dưới.

## Lệnh đã chạy
Thư mục chạy: `/home/vylt/Documents/Agent-project/todo-app` (nhánh `task/TASK-003`). Thư mục log: `/home/vylt/Documents/Agent-project/tasks/TASK-003/work/logs/`.

| Bước | Lệnh | Mã thoát | Tóm tắt | Log |
|---|---|---|---|---|
| Cài đặt | `npm install` | bỏ qua | `node_modules` đã có. Không cài lại, vì R11 cấm đổi phụ thuộc và lockfile phải giữ nguyên | không có |
| Build | `npm run build` | 0 | Build thành công. Cảnh báo duy nhất: Next.js bỏ qua `package-lock.json` ở `Agent-project/` vì nằm ngoài repo git (file đó chưa theo dõi, nằm ngoài todo-app) | `r1-build.log` |
| Test | `npm test` | 0 | 20 file, 304 test pass, 0 fail | `r1-test.log` |
| Test (verbose, chạy thêm để lấy tên test) | `npx vitest run --reporter=verbose` | 0 | 304 pass, 0 fail | `r1-test-verbose.log` |
| Lint | `npm run lint` | 0 | eslint không báo gì | `r1-lint.log` |
| Kiểm tra tài liệu | không có trong PROJECT.md | bỏ qua | | không có |
| Build, biến rỗng | `env NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY= NEXT_PUBLIC_SUPABASE_ANON_KEY= GOOGLE_CLIENT_ID= GOOGLE_CLIENT_SECRET= GOOGLE_REDIRECT_URI= npm run build` | 0 | Build thành công, cùng cảnh báo lockfile | `r1-extra-build.log` |
| Test, biến rỗng | cùng bộ biến rỗng, `npm test` | 0 | 20 file, 304 test pass | `r1-extra-test.log` |

Tên biến key Supabase mà `lib/supabase/env.ts` đọc là `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (dòng 9 và 10). Tôi đặt rỗng cả hai, và đặt rỗng thêm `NEXT_PUBLIC_SUPABASE_ANON_KEY` theo yêu cầu.

Lượt biến rỗng chứng minh build và test không cần giá trị biến môi trường nào. Nó không chứng minh file `.env.local` không được nạp. Next.js và Vitest nạp `.env*` theo thứ tự ưu tiên, và biến đã đặt trên dòng lệnh (kể cả rỗng) được ưu tiên hơn file. Tôi không đọc `.env*` (R10). Việc "không gọi dịch vụ thật" chỉ được hỗ trợ gián tiếp: test pass khi các biến rỗng, và theo tên test, Google và Supabase đều được mock. Tôi không bắt gói tin mạng.

## Lỗi
Không có.

## Dấu hiệu né test
Không phát hiện.
- Tìm `.skip`, `.only`, `.todo`, `xit`, `xdescribe`, `fit`, `fdescribe` trong `tests/`: chỉ khớp 2 dòng `...todo,` (toán tử spread) ở `tests/google-calendar-event.test.ts:163` và `:184`. Đây không phải test bị bỏ qua.
- Không có file test nào bị xóa so với commit gốc `f5c694e` (không có dòng `D` trong `git diff --name-status`).
- Hai file test có sẵn bị sửa:
  - `tests/auth-routes.test.ts`: thêm 20 dòng, không xóa dòng nào.
  - `tests/todo-workspace.test.tsx`: +353 và -38. Các dòng bị xóa là mock `enableDemoGoogleCalendar` và test "chế độ xem trước" (demo). Việc gỡ chế độ demo nằm trong kế hoạch (quyết định 1). Test thay thế gồm "không còn chế độ xem trước/demo ở…", "bật toggle mở cửa sổ liên kết…", "cấp quyền thành công…". Đây là thay đổi theo phạm vi đã duyệt, không phải nới lỏng. Reviewer nên đối chiếu thêm.
- `package.json` và `package-lock.json` của `todo-app`: `git diff f5c694e` rỗng và `git status` không báo gì, nghĩa là không đổi. File `package-lock.json` chưa theo dõi nằm ở `Agent-project/`, ngoài todo-app, không thuộc repo đích.

## Kiểm tra bằng lệnh theo yêu cầu thêm
| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| File `"use client"` import client Supabase | liệt kê file có `use client` trong `app`, `lib`, rồi grep `supabase` và import `@/lib/supabase`, `@supabase`, `google-calendar` trong chính các file đó (danh sách ở `logs/r1-useclient.txt`) | 11 file `use client`, không file nào chứa chuỗi `supabase` hay import các module trên. Đạt |
| `service_role` | grep trong `app lib tests supabase README.md package.json` | Chỉ có trong 2 chỗ chú thích và tài liệu: `supabase/migrations/20260103000000_todos_tighten_grants.sql` dòng 7 và 20 (ghi là không đụng tới), `README.md` dòng 70 và 103 (dặn không dùng). Không có trong code `.ts` hay `.tsx`. Đạt |
| `auth-helpers` | cùng lệnh grep | Không có kết quả. Đạt |
| Test bị skip/only/todo | xem mục trên | Không có |
| `package.json`, `package-lock.json` của todo-app so với `f5c694e` | `git diff --stat f5c694e -- package.json package-lock.json` | Không đổi. Đạt |
| Secret hoặc URL Supabase trong README | grep `eyJ`, `sb_publishable_<8 ký tự>`, `supabase.co`, `GOCSPX` | Không có kết quả. Đạt |

Tôi không chạy git diff cho `.env.example` vì khung chặn các file `.env.*`.

## Đối chiếu tiêu chí nghiệm thu
Tên test lấy từ `logs/r1-test-verbose.log`, toàn bộ đều pass. Mục "đọc code" nghĩa là máy không kiểm được. "Cần dịch vụ thật" nghĩa là chỉ kiểm bằng mock, hành vi thật với Google hoặc Supabase chưa được kiểm.

| AC | Kiểm chứng bằng | Kết quả |
|---|---|---|
| AC-01 Hiển thị cài đặt | `todo-workspace.test.tsx`: "Cài đặt: liên kết Google Calendar > hiển thị mục Liên kết Google Calendar…", "đã liên kết thì toggle bật và hiển thị…". Trạng thái lưu: `google-calendar-sync.test.ts` "trạng thái liên kết > chỉ kết nối OAuth đang bật mới là đã liên kết…" | Có test mock pass. "Tải lại trang không lệch trạng thái" không có test riêng. Phụ thuộc cách đọc trạng thái ở server, cần đọc code. Chưa kiểm bằng máy với DB thật |
| AC-02 Bật toggle và cấp quyền | `google-calendar-routes.test.ts`: connect (chưa đăng nhập, chuyển hướng, state mới mỗi lần bật, chưa cấu hình) và callback (thành công, `access_denied`, lỗi khác, thiếu refresh token, bỏ chọn quyền Calendar, một dòng kết nối khi bật nhiều lần). `google-calendar.test.ts` "buildGoogleAuthUrl … scope calendar.events". `todo-workspace.test.tsx`: bật toggle, từ chối hoặc lỗi, đóng popup, popup bị chặn | Có test mock pass. Popup và consent thật của Google không kiểm bằng máy được. "Quyền tối thiểu" chỉ có test kiểm scope `calendar.events` trong URL, còn đánh giá đủ hay thừa là việc của reviewer |
| AC-03 Đồng bộ Todo | `google-calendar-event.test.ts`: `buildCalendarEventPayload` (tiêu đề, mô tả, `due_at` +1 giờ, offset múi giờ, mô tả rỗng). `google-calendar-sync.test.ts`: "đồng bộ cả Todo cũ lẫn mới có due_at", "due_at không hợp lệ: bỏ qua", "chỉ ghi google_event_id và google_event_link", "đồng bộ lặp… lần 2 PATCH đúng sự kiện đã lưu, không POST". `upsertGoogleCalendarEvent`: "đã có sự kiện: PATCH, không POST", "POST gặp 409 chuyển sang PATCH" | Có test mock pass. Sự kiện trùng và múi giờ trên Google Calendar thật không kiểm bằng máy được. Test "chỉ ghi google_event_id…" kiểm cột được cập nhật qua mock, chưa kiểm trên DB thật |
| AC-04 Nhắc nhở | `reminders.test.ts` (6 test). `google-calendar-event.test.ts` "nhắc nhở của từng Todo được xử lý độc lập", "nhắc nhở không ánh xạ được: gửi khác…". `google-calendar-actions.test.ts`: "mặc định tắt: không ghi reminder_minutes", "giá trị không hợp lệ (7, abc, -1, 99999): từ chối", "chuyển nhắc nhở về Tắt: lưu null và gửi overrides rỗng". `todo-workspace.test.tsx` "form tạo có ô Nhắc nhở với 7 lựa chọn…" | Có test mock pass. Thông báo thực tế trên Google Calendar không kiểm bằng máy được. Cột `reminder_minutes` có migration `20260107000000_todos_reminder_and_google_cleanup.sql`, nhưng việc áp dụng lên DB thật không kiểm được |
| AC-05 Tắt toggle | `google-calendar-sync.test.ts` "disconnectGoogleCalendarForUser (tắt toggle)": xóa token, đặt chưa liên kết và thu hồi, thu hồi thất bại vẫn ngắt, lỗi DB thì không thu hồi, "sau khi ngắt: đồng bộ không gửi request nào…". `google-calendar-actions.test.ts` "disconnectGoogleCalendar (server action…)": thành công, chưa đăng nhập, lỗi DB, "sau khi tắt, Đồng bộ ngay không gửi request". `todo-workspace.test.tsx` "tắt toggle: gọi ngắt liên kết…", "tắt toggle thất bại…" | Có test mock pass. "Sự kiện cũ được giữ nguyên" suy ra từ việc không có test gọi DELETE khi ngắt, nhưng không có test khẳng định rõ điều này. Chưa có kiểm chứng tự động trực tiếp. Todo "không bị sửa, xóa" cũng chưa có assert riêng ở nhánh ngắt liên kết, cần đọc code. Việc thu hồi token trên Google thật không kiểm được |
| AC-06 Token và lỗi API | `google-calendar-sync.test.ts` "refresh token": hết hạn và refresh thành công, còn hạn thì không refresh, `invalid_grant` chuyển về chưa liên kết, không có refresh token, 503 kéo dài không ngắt liên kết, thiếu CLIENT_ID/SECRET, 401 làm mới đúng một lần. "lỗi API khi đồng bộ": 500, 429, timeout, 400 một sự kiện, lỗi tải Todo. `google-calendar-event.test.ts` "thử lại, timeout và giới hạn request" (Retry-After, 429 dừng sau 3 lần, 403 rateLimitExceeded, 503, lỗi mạng, `AbortSignal.timeout`), "thông báo lỗi và log không chứa token…" | Có test mock pass. "Token không trả cho trình duyệt" và "token chỉ ở server" cần đọc code, thử trực tiếp bằng test chỉ gián tiếp (callback trả HTML, email được thoát). Chưa có kiểm chứng tự động trực tiếp cho dữ liệu trả về client ngoài test log không chứa token |
| AC-07 Bảo mật | Kiểm bằng lệnh ở bảng trên: không `use client` import Supabase, không `service_role` trong code, không `auth-helpers`, không secret trong README. State OAuth: `google-calendar-routes.test.ts` (thiếu state, state sai, thiếu cookie, state rỗng). Không đăng nhập bằng OAuth hoặc magic link: `auth-confirm-route.test.ts` (từ chối `magiclink`, `signup`, `email`, `invite`, `email_change`, loại rỗng, tham số `code` PKCE) | Các phần kiểm bằng lệnh và test mock đạt. Các mục cần đọc code, máy không kiểm được: không hardcode Supabase URL/key trong code, không gọi Supabase từ trình duyệt ngoài việc không có import ở file `use client`, và việc agent không đọc `.env*` |
| AC-08 Kiểm thử | Mỗi mục trong AC có test tương ứng ở các hàng trên: bật/tắt, cấp quyền thành công, từ chối, hủy, lỗi, ánh xạ Todo và nhắc nhở, đồng bộ lặp, refresh thành công và thất bại, lỗi API, timeout, 429. Mock: lượt chạy biến rỗng pass. Build, test, lint: mã thoát 0 | Đạt theo máy. "Không gọi Google API thật" chỉ được hỗ trợ gián tiếp, vì test pass khi biến Google rỗng và dùng mock fetch. Tôi không bắt mạng. Bằng chứng trực tiếp phải xem reviewer đọc code test |
| AC-09 Tài liệu | `README.md` (đọc mục lục bằng grep tiêu đề): có "Chạy test với mock" (dòng 128), "Liên kết Google Calendar" (dòng 197) với "Bật và tắt liên kết", "Luồng cấp quyền và callback", "Quy tắc đồng bộ Todo", "Quy tắc nhắc nhở", "Cấu hình Google Cloud Console"; grep không thấy secret hay URL Supabase thật | Không có lệnh kiểm tra tài liệu. Chỉ xác nhận tiêu đề có mặt và không có chuỗi secret. Nội dung đúng hay sai và `.env.example` đã cập nhật hay chưa: máy không kiểm được (khung chặn `.env.*`). Cần reviewer đọc |
| AC-B1 Quên mật khẩu (form, thông báo trung tính) | `forgot-password-action.test.ts` (7 test): email hợp lệ gọi Supabase với `redirectTo` về route xác nhận, x-forwarded-host, "thông báo giống nhau cho mọi email…", email rỗng, giới hạn tần suất, lỗi khác, lỗi mạng | Có test mock pass. Việc trang `/login` có liên kết "Quên mật khẩu?" và form có nhãn: không có test riêng trong danh sách, cần đọc code. Chưa có kiểm chứng tự động |
| AC-B2 Route xác nhận | `auth-confirm-route.test.ts` (18 test): recovery hợp lệ, mặc định `/reset-password`, loại khác bị từ chối, thiếu tham số, Supabase lỗi hoặc ném lỗi, 5 giá trị `next` trỏ ra ngoài, `next` nội bộ được giữ, tham số `code` bị từ chối | Có test mock pass. Việc Supabase thật tạo phiên không kiểm được |
| AC-B3 Đặt lại mật khẩu | `reset-password-action.test.ts` (8 test): thành công về `/`, không khớp, quá ngắn, để trống, chưa có phiên, `weak_password`, lỗi khác, lỗi mạng | Có test mock pass. Giao diện form (hai ô, nhãn) chưa có test riêng ngoài `password-field.test.tsx` "đặt lại mật khẩu: hai ô, mỗi ô một nút độc lập". Phần "chỉ dùng được khi có phiên" ở mức trang: `auth-routes.test.ts` "/reset-password cần đăng nhập…" |
| AC-B4 Chuyển hướng | `auth-routes.test.ts`: 4 test cũ vẫn pass (hành vi `/`, `/login`, `/register` không đổi) và 4 test mới "quên / đặt lại mật khẩu" | Có test mock pass. Middleware chạy thật trên Next.js không kiểm bằng máy được |
| AC-B5 Nút mắt | `password-field.test.tsx` (4 test): mặc định ẩn, bấm thì hiện, `type=button` không gửi form, giữ id, name, autoComplete, hai ô độc lập | Có test pass. `aria-label` đổi theo trạng thái và `aria-pressed` có thể được kiểm trong test đầu, tôi không đọc nội dung assert. `:focus-visible` và dùng bàn phím: chưa có kiểm chứng tự động, cần đọc code hoặc xem CSS |
| AC-B6 Test cho nhóm B | Các test nêu ở B1 đến B5. Build, test, lint thoát 0. Không file `use client` import Supabase (kiểm bằng lệnh). Không thêm thư viện (package.json không đổi) | Đạt theo máy |
| AC-B7 README | Có tiêu đề "Quên mật khẩu" (dòng 149), "Cấu hình bắt buộc trong Supabase Dashboard" (dòng 167), "Nút ẩn/hiện mật khẩu" (dòng 188) | Chỉ xác nhận tiêu đề. Nội dung có đúng với route `/auth/confirm` và mẫu email hay không: máy không kiểm được, cần reviewer đọc |

## Ghi chú môi trường
- Node và npm đã có `node_modules`. Vitest 5.1.1. Cảnh báo của Vitest: plugin `vite-tsconfig-paths` đã thừa (không phải lỗi).
- Build cảnh báo: Next.js bỏ qua `package-lock.json` ở `/home/vylt/Documents/Agent-project/` vì nằm ngoài repo `todo-app`. Cảnh báo này xuất hiện cả lúc biến có giá trị và lúc biến rỗng. Nó không làm build lỗi.
- Test không chập chờn: build, test và test biến rỗng đều chạy lần đầu và đạt, chưa cần chạy lại.
- Tôi không đọc và không ghi file `.env*` nào (R10).
- Không sửa file nào trong repo đích. Chỉ ghi vào `tasks/TASK-003/work/logs/` và file này.
- Lệnh cài đặt `npm install` không chạy vì đã có `node_modules` và cần giữ lockfile nguyên vẹn.

## Log
`r1-build.log`, `r1-test.log`, `r1-test-verbose.log`, `r1-lint.log`, `r1-extra-build.log`, `r1-extra-test.log`, `r1-useclient.txt` trong `/home/vylt/Documents/Agent-project/tasks/TASK-003/work/logs/`.
