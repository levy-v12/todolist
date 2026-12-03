# Bản chấm — TASK-003 — vòng 1

VERDICT: FAIL
SCORE: 85/100
BLOCKERS: B1, B6

Bài đạt đúng 85 điểm nhưng vẫn FAIL vì có lỗi chặn: route `/auth/confirm` bị open redirect. Cách lách là chèn tab hoặc xuống dòng (`/%09/evil.example`) vào tham số `next`, khi đó `safeNext` cho qua. AC-B2 vì vậy chưa đạt. Phần Google Calendar, nhắc nhở, tắt liên kết và README nhìn chung tốt, test bám hành vi.

## Điểm
| Tiêu chí | Điểm | Tối đa | Lý do trừ (kèm dẫn chứng) |
|---|---|---|---|
| C1 Đúng yêu cầu | 24 | 30 | -6: AC-B2 chưa đạt. Yêu cầu là "chỉ chuyển hướng tới đường dẫn nội bộ", nhưng `safeNext` ở `todo-app/app/auth/confirm/route.ts:7-17` chỉ kiểm `startsWith("/")`, `//` và `/\`. Sau đó `new URL(path, origin)` ở `:20` bỏ các ký tự tab, CR, LF (đúng chuẩn WHATWG), nên `next=/%09/evil.com` thành `//evil.com` và trỏ ra ngoài. Tôi kiểm bằng node: `new URL("/\t/evil.com","https://app.example").href` trả `https://evil.com/`. Kết quả tương tự với `/\n/evil.com`, `/\r/evil.com`, `/\t\\evil.com`. `URLSearchParams("next=/%09/evil.com").get("next")` giải mã ra `"/\t/evil.com"` |
| C2 Đúng phạm vi | 15 | 15 | Mọi file đều nằm trong `todo-app/`. `.env*` không đổi (git status của repo đích không có). `package.json` không đổi. Phần quên mật khẩu nằm trong phạm vi bổ sung mà người dùng đã chốt (plan.md). Chỗ sửa `lib/repeat.ts:139,169` chỉ đổi kiểu, hành vi không đổi, và có lý do (build). Bỏ "[Đã xong]" để khớp AC-03 là hợp lý |
| C3 Chất lượng code | 15 | 20 | -4: lỗ hổng open redirect nêu ở C1, kiểm tra theo kiểu chuỗi thay vì so origin sau khi dựng URL (`app/auth/confirm/route.ts:7-21`). -1: điều kiện tranh chấp giữa làm mới token và ngắt liên kết. `refreshAndStoreToken` ghi lại `access_token` mà không kiểm `enabled` (`lib/google-calendar.ts:601-608`). Nếu một lượt đồng bộ đang làm mới token đúng lúc người dùng tắt toggle thì token mới bị ghi vào dòng đã ngắt, trái AC-05 "thông tin xác thực được xoá" |
| C4 Test | 17 | 20 | -2: `tests/auth-confirm-route.test.ts:78-90` chỉ thử 5 giá trị `next` và thiếu nhóm có ký tự tab/CR/LF, nên lỗ hổng lọt qua. Phải assert theo origin của URL kết quả. -1: không test giao diện cho liên kết "Quên mật khẩu?" ở `/login` và trang `/forgot-password` (form có nhãn, hiện lỗi `invalid_link`). AC-B1 ở phần giao diện chỉ kiểm được bằng đọc code (`app/login/page.tsx:18-22`) |
| C5 Tài liệu | 9 | 10 | -1: `README.md:161` viết "`next` trỏ ra ngoài thì bị bỏ qua", không đúng với code hiện tại (xem C1). Các phần còn lại khớp code: bật/tắt, callback, scope, quy tắc đồng bộ, bảng nhắc nhở, retry, migration 07, mục chạy test với mock |
| C6 Bàn giao | 5 | 5 | Ba bản bàn giao đủ mục, nêu rõ việc còn tồn (`.env.example`, migration chưa chạy, chưa thử với dịch vụ thật, PKCE `code` không hỗ trợ). Số dòng dẫn ra khớp code |

Tổng 85/100. FAIL vì có lỗi chặn.

## Tiêu chí nghiệm thu
| AC | Kết quả | Ở đâu trong diff | Kiểm chứng |
|---|---|---|---|
| AC-01 | Đạt | `app/page.tsx:79-110`: mỗi lần tải trang đọc trạng thái từ DB, `enabled` chỉ đúng khi `mode==='oauth'`. Switch ở `app/google-calendar-modals.tsx:143-146` dùng `aria-checked={googleConnection.enabled}`. Tải lại không lệch vì trạng thái lấy từ server, không lấy từ state cục bộ | `todo-workspace.test.tsx` "hiển thị mục Liên kết Google Calendar…", "đã liên kết thì toggle bật"; log `r1-test-verbose.log:292` |
| AC-02 | Đạt | `connect/route.ts:33-43` (state ngẫu nhiên, cookie httpOnly). `callback/route.ts:89-180` (state so sánh hằng thời gian, từ chối/lỗi dùng thông báo cố định, kiểm scope và refresh token, upsert theo `user_id`). Modal phát hiện popup bị đóng (`google-calendar-modals.tsx:306-324`). Scope tối thiểu là `calendar.events` cộng `userinfo.email` (`lib/google-calendar.ts:26-30`) | `google-calendar-routes.test.ts`, workspace test (từ chối, đóng popup, popup bị chặn) |
| AC-03 | Đạt | `buildCalendarEventPayload` (`lib/google-calendar.ts:399-432`): `summary` bằng tiêu đề, mô tả lấy văn bản thuần, giờ UTC tuyệt đối. Id sự kiện suy ra từ UUID và gặp 409 thì PATCH (`:437-508`). Đồng bộ chỉ ghi cột `google_event_id`/`google_event_link` (`:737-755`). Todo không có `due_at` thì bỏ qua (`:699`, `:723`) | `google-calendar-event.test.ts`, `google-calendar-sync.test.ts` ("đồng bộ lặp… không POST", "chỉ ghi google_event_id…") |
| AC-04 | Đạt | `lib/reminders.ts:70-112`: `useDefault:false`, giá trị không ánh xạ được thì gửi overrides rỗng. `app/actions.ts` chỉ ghi `reminder_minutes` khi form có trường này | `reminders.test.ts`, `google-calendar-actions.test.ts` |
| AC-05 | Đạt (còn rủi ro tranh chấp, xem C3) | `disconnectGoogleCalendarForUser` (`lib/google-calendar.ts:820-850`) xoá token trước rồi mới thu hồi. Không đụng Todo và không xoá sự kiện. `removeTodoFromGoogleCalendarIfLinked` và sync đều thoát sớm khi chưa liên kết (`:689`, `:804`) | `tests/google-calendar-sync.test.ts:518-544` assert không có DELETE, `state.todos` không đổi, không ghi bảng `todos`. Tester viết là "không có assert rõ" nhưng thực tế test có assert này |
| AC-06 | Đạt | `app/page.tsx:87-90` không select cột token. Trang popup chỉ có email và thông báo (`lib/google-calendar-popup.ts`). Log chỉ ghi loại lỗi và mã HTTP (`lib/google-calendar.ts:89-98`). Có retry, timeout, `Retry-After` (`:205-240`). `invalid_grant` thì chuyển về chưa liên kết (`:574-599`) | Nhóm test "refresh token", "lỗi API", "thử lại, timeout…" |
| AC-07 | Đạt | Không file `"use client"` nào import Supabase (`logs/r1-useclient.txt`). Grep không thấy `service_role`, `auth-helpers` hay URL/key Supabase trong `app lib tests`. State OAuth được kiểm. `/auth/confirm` chỉ nhận `type=recovery` kèm `token_hash` và từ chối `code`, `magiclink`… (`route.ts:38-46`) | `auth-confirm-route.test.ts`, `google-calendar-routes.test.ts` (state) |
| AC-08 | Đạt | 5 file test Google mới, `tests/helpers/fake-supabase.ts`, mock `fetch` | `r1-test.log`: 304 passed. `r1-lint.log` và `r1-build.log` exit=0. Lượt chạy với biến rỗng pass |
| AC-09 | Đạt | `README.md:37-66`, `128-134`, `197-309` | Đã đối chiếu với code, khớp. `.env.example`: README chỉ ghi "thêm vào nếu thiếu" (xem Cần làm rõ) |
| AC-B1 | Đạt | `app/login/page.tsx:18-22`. Form có nhãn ở `app/auth-form.tsx:85-121`. Thông báo trung tính ở `app/forgot-password/actions.ts:7-48` | `forgot-password-action.test.ts` (7 test). Phần giao diện chỉ kiểm bằng đọc code |
| AC-B2 | **Chưa đạt** | `app/auth/confirm/route.ts:7-21` lọc `next` nhưng lách được bằng tab/CR/LF | Đã kiểm bằng node (xem C1). Test `auth-confirm-route.test.ts:78-90` không có ca này |
| AC-B3 | Đạt | `app/reset-password/actions.ts:9-57`. `SignedInOnly` ở `app/auth-page.tsx:40-47` | `reset-password-action.test.ts` (8 test) |
| AC-B4 | Đạt | `lib/supabase/auth-routes.ts:2-15` | `auth-routes.test.ts`: 4 test cũ pass, 4 test mới |
| AC-B5 | Đạt | `app/auth-form.tsx:46-58`: `type="button"`, `aria-label` đổi theo trạng thái, có `aria-pressed`, `focus-visible:outline-*`. Là `<button>` thật nên dùng được bằng bàn phím. Mặc định ẩn | `password-field.test.tsx` (4 test) |
| AC-B6 | Đạt một phần | Có đủ test theo danh sách, nhưng test "`next` trỏ ra ngoài" chưa đủ để bắt lỗi thật | Như AC-B2 |
| AC-B7 | Đạt (trừ câu sai ở dòng 161) | `README.md:149-195` | Đã đối chiếu với route và các action |

## Lỗi chặn
| Mã | Mô tả | Dẫn chứng |
|---|---|---|
| B1 | AC-B2 chưa đạt: `/auth/confirm` có thể chuyển hướng ra ngoài app | `app/auth/confirm/route.ts:7-21`. Kiểm bằng node: `next="/\t/evil.com"` qua được `safeNext`, rồi `new URL(...)` cho ra `https://evil.com/` |
| B6 | Lỗ hổng open redirect, kèm đăng nhập giả mạo (login CSRF). Kẻ tấn công tự yêu cầu đặt lại mật khẩu cho tài khoản của mình và lấy `token_hash` trong email. Sau đó gửi cho nạn nhân `…/auth/confirm?token_hash=<của kẻ tấn công>&type=recovery&next=/%09/evil.example`. Nạn nhân bị đăng nhập vào tài khoản kẻ tấn công rồi bị đưa sang trang ngoài, nơi kẻ tấn công có thể dựng trang giả để lấy mật khẩu | Cùng dẫn chứng như trên |

## Danh sách cần sửa
| # | Agent | File:dòng | Vấn đề | Yêu cầu sửa | Mức |
|---|---|---|---|---|---|
| 1 | coder | `todo-app/app/auth/confirm/route.ts:7-21` | `safeNext` lách được bằng tab/CR/LF (open redirect) | Cách đơn giản nhất: luôn chuyển tới `/reset-password` và bỏ tham số `next`. Cách này cũng thu hẹp khả năng dùng liên kết recovery để vào thẳng `/`. Nếu giữ `next` thì phải dựng `new URL(next, origin)` rồi chỉ chấp nhận khi `url.origin === request.nextUrl.origin`, và chỉ chuyển tới `url.pathname + url.search` | chặn |
| 2 | coder | `todo-app/tests/auth-confirm-route.test.ts:78-90` | Thiếu các ca vượt lọc | Thêm `"/\t/evil.example"`, `"/\n/evil.example"`, `"/\r/evil.example"`, `"/\t\\evil.example"` (truyền qua `encodeURIComponent`). Assert origin của URL kết quả là origin của app | chặn (đi kèm mục 1) |
| 3 | coder | `todo-app/lib/google-calendar.ts:601-608` | Làm mới token có thể ghi token vào dòng vừa ngắt liên kết | Thêm `.eq("enabled", true)` vào lệnh update sau khi refresh, hoặc cách tương đương, để không ghi token vào kết nối đã tắt. Thêm test cho trường hợp này | phải sửa |
| 4 | coder | `todo-app/tests/` (mới) | Không có test giao diện cho liên kết "Quên mật khẩu?" ở `/login` và trang `/forgot-password` | Thêm test render: liên kết trỏ `/forgot-password`, ô email có nhãn, `error=invalid_link` hiện thông báo cố định, mã lạ không hiện gì | nên sửa |
| 5 | doc-editor | `todo-app/README.md:161` | Mô tả quy tắc `next` không khớp với code sau khi sửa | Cập nhật sau khi coder sửa mục 1. Nếu bỏ `next` thì ghi "luôn chuyển tới `/reset-password`", đồng thời sửa dòng 175 và 182 (mẫu email, phần `?next=`) cho khớp | phải sửa |

## Kiểm lại danh sách vòng trước (từ vòng 2)
Không áp dụng (vòng 1).

## Cần làm rõ
1. **`.env.example`**: không ai đọc được. Repo đích không báo file này thay đổi so với `f5c694e`. README (`README.md:57`) chỉ ghi "cần có các dòng sau (thêm vào nếu thiếu)". Người dùng cần tự xác nhận file đã có `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`. Tôi không trừ điểm vì AC-09 ghi "nếu thực sự cần" và khung chặn đọc file này.
2. **Tin header khi dựng `redirectTo`** (`app/forgot-password/actions.ts:11-19`): origin lấy từ `x-forwarded-host`/`host`. Rủi ro gửi liên kết có token tới miền lạ được Supabase chặn nhờ danh sách Redirect URLs, và gợi ý ký tự đại diện trong README (`/auth/confirm**`) vẫn gắn với miền của người dùng nên ổn. Tuy vậy, nếu `redirectTo` không nằm trong danh sách, Supabase dùng Site URL (không có `?`), và mẫu `{{ .RedirectTo }}&token_hash=…` (`README.md:179`) sẽ ra một liên kết hỏng. Nếu bỏ `next` (mục 1), nên chuyển hẳn sang mẫu `{{ .SiteURL }}/auth/confirm?token_hash=…&type=recovery`. Cần người dùng thử với Supabase thật.
3. **Liên kết recovery như một đường đăng nhập**: theo bản chất của Supabase, liên kết recovery tạo một phiên đầy đủ, nên người nhận email có thể vào app mà không đặt mật khẩu mới. Đây là hệ quả của chức năng quên mật khẩu mà người dùng đã chấp nhận, khác với magic link (route từ chối `magiclink`, `email`, `code`). Giữ `next` cố định ở `/reset-password` giảm được phần nào nhưng không loại bỏ hẳn. Người dùng cần xác nhận chấp nhận điều này.
4. **Token Google trong DB**: lưu dạng văn bản thuần. Bảng `google_calendar_connections` cấp `select` cho `authenticated` theo RLS `user_id = auth.uid()` (migration `20260104…:28-60`, có từ commit gốc). App không trả token cho trình duyệt (`app/page.tsx:87-90`). Nhưng phiên Supabase nằm trong cookie (không httpOnly) cùng publishable key cho phép chủ tài khoản tự đọc token của mình qua REST. Cần chốt xem như vậy có trái AC-06 hay không. Nếu có thì thu hồi `select` trên các cột token (cấp theo cột). Thiết kế này có từ trước task nên tôi không trừ điểm.
5. **`lib/repeat.ts`**: lời coder "build ở commit gốc fail" chưa được kiểm lại (tôi không chạy build vì việc đó ghi `.next`). Thay đổi chỉ ở kiểu, không đổi hành vi, nên không trừ điểm.
6. **Migration 07 chạy lại an toàn**: đúng. Có `add column if not exists`, các lệnh `update` lặp lại không đổi kết quả, và `grant` cũng vậy.
7. **XSS ở trang popup**: không thấy. `escapeHtml` áp dụng cho title và body, JSON thoát `<` và U+2028/2029, `postMessage` gửi tới đúng origin, phía nhận kiểm `event.origin`.
8. **Lộ email đã đăng ký ở `/forgot-password`**: không thấy. Thông báo luôn trung tính, và lỗi giới hạn tần suất không phụ thuộc email.

File liên quan:
- /home/vylt/Documents/Agent-project/todo-app/app/auth/confirm/route.ts
- /home/vylt/Documents/Agent-project/todo-app/tests/auth-confirm-route.test.ts
- /home/vylt/Documents/Agent-project/todo-app/lib/google-calendar.ts
- /home/vylt/Documents/Agent-project/todo-app/app/forgot-password/actions.ts
- /home/vylt/Documents/Agent-project/todo-app/README.md
