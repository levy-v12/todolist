# Bản chấm — TASK-003 — vòng 2

VERDICT: PASS
SCORE: 99/100
BLOCKERS: không có

Cả 5 mục của danh sách cần sửa vòng 1 đã được sửa đúng. Route `/auth/confirm` không còn đọc tham số nào để quyết định đích chuyển hướng. Cả hai đích đều là hằng số (`/reset-password` và `/forgot-password?error=invalid_link`) dựng trên `request.nextUrl.origin`, nên open redirect đã hết, kể cả ở nhánh lỗi. Sửa đổi vòng 2 không làm hỏng AC nào đã đạt ở vòng 1. Chỉ trừ 1 điểm ở C4 vì một test phụ kiểm chi tiết cài đặt.

## Điểm
| Tiêu chí | Điểm | Tối đa | Lý do trừ (kèm dẫn chứng) |
|---|---|---|---|
| C1 Đúng yêu cầu | 30 | 30 | Không trừ. AC-B2 nay đã đạt. `todo-app/app/auth/confirm/route.ts:4,6-13,32` chỉ chuyển hướng tới hai đường dẫn hằng trên origin của chính app. Code không còn đọc `next`, `safeNext` đã bị xoá. Tôi kiểm bằng node: `new URL("/reset-password", o)` và `new URL("/forgot-password?error=invalid_link", o)` đều cho `origin === o` (thử với `https://app.example.vn` và `http://localhost:3000`). Các AC còn lại vẫn đạt (xem bảng AC) |
| C2 Đúng phạm vi | 15 | 15 | Không trừ. Các file có mtime sau `review-r1.md` (09:46:20) đúng là các file coder và doc-editor khai: `app/auth/confirm/route.ts`, `app/forgot-password/actions.ts`, `lib/google-calendar.ts`, `README.md`, `tests/auth-confirm-route.test.ts`, `tests/forgot-password-action.test.ts`, `tests/forgot-password-ui.test.tsx`, `tests/google-calendar-sync.test.ts`, `tests/helpers/fake-supabase.ts`. Tất cả nằm trong `todo-app/`. `fake-supabase.ts` không có tên trong danh sách file giao nhưng là helper test, nằm trong phạm vi của yêu cầu, và việc sửa là cần thiết để test được mục 3. `.env*` và `package.json` không đổi |
| C3 Chất lượng code | 20 | 20 | Không trừ. Mục 3 đã sửa đúng nguyên nhân gốc: lệnh update có thêm `.eq("enabled", true).select("user_id")`. Nếu không ghi được dòng nào thì ném `GoogleApiError("disconnected")` (`lib/google-calendar.ts:605-617`). Lỗi `disconnected` không nằm trong `isPerEventError` (`:676-684`) nên cả lượt đồng bộ dừng, và `needsReauth` chỉ đặt khi gặp `invalid_grant` (`:779-782`). Có thông báo cố định (`:71`). Bảng `google_calendar_connections` có grant `select` cho `authenticated` (migration `20260104…:30`), nên `.select()` sau update chạy được dưới RLS. Route confirm gọn, không lặp code |
| C4 Test | 19 | 20 | -1: test "lệnh ghi token sau refresh có điều kiện enabled=true" (`tests/google-calendar-sync.test.ts:428-450`) assert `tokenWrite?.filters` chứa `["enabled", true]`. Đây là kiểm chi tiết cài đặt (cách dựng truy vấn), không phải hành vi. Hành vi đã có test ở `:387-426` (kịch bản tranh chấp thật: không có token mới trong dòng, chỉ 1 request tới Google, không ghi Todo, `needsReauth` undefined). Phần còn lại tốt: bảng 11 giá trị `next` assert theo origin, pathname và search rỗng (`tests/auth-confirm-route.test.ts:78-98`). `forgot-password-ui.test.tsx` có 8 test render, gồm cả mã lỗi lạ `__proto__`/`constructor` |
| C5 Tài liệu | 10 | 10 | Không trừ. `README.md:161` khớp với `route.ts` (luôn chuyển `/reset-password`, bỏ qua `next`). `README.md:175` khớp với `actions.ts:31` (`<origin>/auth/confirm`, không có tham số). `README.md:179` dùng mẫu `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`, khớp với các tham số route đọc (`route.ts:21-22`). `README.md:305` khớp với kind `disconnected`. Đã grep: không còn câu nào mô tả `next` hay `{{ .RedirectTo }}` như hành vi đang có |
| C6 Bàn giao | 5 | 5 | Không trừ. Hai bản bàn giao đủ mục, số dòng dẫn ra khớp code (`route.ts:4,32`, `actions.ts:31`, `google-calendar.ts:55,71,613,616`). Coder nêu rõ việc xoá test và lý do. Các dòng log mà `test-r2.md` dẫn ra khớp (`r2-test-verbose.log:197-198, 224-232, 295-302`, `r2-test.log` 319 passed exit=0, lint và build exit=0). Coder khai "thay bằng bảng 11 giá trị" mà không nói rõ 5 test là đổi tên, nhưng tester đã đối chiếu và nội dung không sai |

Tổng 99/100.

## Tiêu chí nghiệm thu
| AC | Kết quả | Ở đâu trong diff | Kiểm chứng |
|---|---|---|---|
| AC-01 | Đạt | `app/page.tsx:79-110`, `app/google-calendar-modals.tsx:143-146`. Vòng 2 không đổi | `todo-workspace.test.tsx`; `r2-test.log` 319 pass |
| AC-02 | Đạt | `connect/route.ts`, `callback/route.ts`, `lib/google-calendar.ts:26-30`. Vòng 2 không đổi | `google-calendar-routes.test.ts`, workspace test; r2 pass |
| AC-03 | Đạt | `lib/google-calendar.ts` `buildCalendarEventPayload`, upsert theo id, sync chỉ ghi `google_event_id`/`google_event_link` (`:746-758`) | `google-calendar-event.test.ts`, `google-calendar-sync.test.ts`; r2 pass |
| AC-04 | Đạt | `lib/reminders.ts`, `app/actions.ts`. Vòng 2 không đổi | `reminders.test.ts`, `google-calendar-actions.test.ts` |
| AC-05 | Đạt (rủi ro tranh chấp của vòng 1 đã xử lý) | `disconnectGoogleCalendarForUser` (`lib/google-calendar.ts:829-859`). Ghi token có điều kiện `enabled=true` (`:605-617`) | `google-calendar-sync.test.ts:387-426`; `r2-test-verbose.log:197` |
| AC-06 | Đạt | Token không về trình duyệt, thông báo lỗi cố định (`:55-71`). Có retry/timeout, `invalid_grant` thì về chưa liên kết (`:596-600`) | Nhóm test refresh token, lỗi API; r2 pass |
| AC-07 | Đạt | `/auth/confirm` chỉ nhận `type=recovery` kèm `token_hash` (`route.ts:25-31`), không nhận `code`. Grep `service_role\|auth-helpers` trong `app lib tests`: không có. Không file `"use client"` nào chứa `supabase` | `auth-confirm-route.test.ts:45-53,100-105` |
| AC-08 | Đạt | Các file test mock, `tests/helpers/fake-supabase.ts` | `r2-test.log` 21 file, 319 pass. `r2-lint.log` và `r2-build.log` exit=0. Lượt biến rỗng `r2-extra-*` pass |
| AC-09 | Đạt | `README.md` các mục Google Calendar, `:295-310` (có thêm câu về ngắt liên kết giữa lúc làm mới) | Đã đối chiếu với code |
| AC-B1 | Đạt | `app/login/page.tsx:19-21`, `app/forgot-password/page.tsx:36-57`, `app/forgot-password/actions.ts:21-47` | `forgot-password-action.test.ts` (7 test), `forgot-password-ui.test.tsx` (8 test, `r2-test-verbose.log:295-302`) |
| AC-B2 | Đạt | `app/auth/confirm/route.ts:4-13,19-39`: chỉ nhận `recovery`, đích chuyển hướng là hằng trên origin của app, liên kết sai hoặc hết hạn thì về `/forgot-password?error=invalid_link` | `auth-confirm-route.test.ts:78-98` (gồm tab/LF/CR, `//`, `/\`, URL tuyệt đối); `r2-test-verbose.log:224-232`; tôi tự kiểm thêm bằng node |
| AC-B3 | Đạt | `app/reset-password/actions.ts`, `app/auth-page.tsx`. Vòng 2 không đổi | `reset-password-action.test.ts` (8 test) |
| AC-B4 | Đạt | `lib/supabase/auth-routes.ts`. Vòng 2 không đổi | `auth-routes.test.ts` |
| AC-B5 | Đạt | `app/auth-form.tsx` `PasswordField`. Vòng 2 không đổi | `password-field.test.tsx` |
| AC-B6 | Đạt | Có đủ test theo danh sách. Ca "`next` trỏ ra ngoài" nay assert theo origin của URL kết quả | `r2-test.log` 319 pass; lint và build sạch; không thêm thư viện (`package.json` không đổi theo `test-r2.md`) |
| AC-B7 | Đạt | `README.md:149-186`: luồng, Redirect URLs, mẫu email "Reset Password" theo `token_hash` + `type=recovery`, nút ẩn/hiện mật khẩu | Đã đối chiếu với `route.ts` và `actions.ts:31` |

## Lỗi chặn
| Mã | Mô tả | Dẫn chứng |
|---|---|---|
| — | Không có | — |

Về R6 (dữ kiện 3): xoá test "next là đường dẫn nội bộ khác: được giữ" là thay đổi hành vi chính đáng, không phải né test. Hành vi đó bị loại có chủ đích theo phương án sửa mục 1 (cũng là phương án bản chấm vòng 1 khuyến nghị). Ca `/trang-khac` và `/` được giữ trong bảng mới với assert ngược lại, chặt hơn: origin, pathname và search rỗng (`tests/auth-confirm-route.test.ts:88-97`). 3 assert `redirectTo` trong `forgot-password-action.test.ts:38,52,60` vẫn so giá trị chính xác, không bị nới. 5 test còn lại chỉ đổi tên và giữ nguyên giá trị, `r2-names-*.txt` xác nhận.

Về `fake-supabase.ts` (dữ kiện 4): lệnh update trên bảng connections nay chỉ ghi khi các bộ lọc khác `user_id` khớp (`tests/helpers/fake-supabase.ts:69-76`). Trước vòng 2, mọi lệnh update trên bảng này trong code chỉ lọc theo `user_id`, nên kết quả của test cũ không đổi. `writes` vẫn được ghi trước khi lọc (`:60`). Thay đổi này làm fake sát với Postgres hơn và không làm test cũ yếu đi.

## Danh sách cần sửa
| # | Agent | File:dòng | Vấn đề | Yêu cầu sửa | Mức |
|---|---|---|---|---|---|
| 1 | coder | `todo-app/tests/google-calendar-sync.test.ts:428-450` | Test assert bộ lọc của truy vấn (`filters` chứa `["enabled", true]`), tức là kiểm chi tiết cài đặt chứ không kiểm hành vi | Có thể bỏ test này, vì test `:387-426` đã kiểm hành vi. Hoặc đổi thành kịch bản hành vi: dòng `enabled=false` từ trước khi refresh thì token mới không được lưu | nên sửa |

## Kiểm lại danh sách vòng trước (từ vòng 2)
| # | Trạng thái | Ghi chú |
|---|---|---|
| 1 | Đã sửa | `safeNext`/`next` đã bị bỏ. Thành công thì chuyển tới `RESET_PATH` (`route.ts:4,32`), lỗi thì về `/forgot-password?error=invalid_link` (`:11-13`), cả hai trên `request.nextUrl.origin`. `redirectTo` của action thành `<origin>/auth/confirm` (`actions.ts:31`). Không còn đường chuyển hướng ra ngoài, kể cả ở nhánh lỗi và nhánh `catch` |
| 2 | Đã sửa | Bảng 11 ca có `/\t/`, `/\n/`, `/\r/`, `/\t\\` (đi qua `encodeURIComponent`), assert origin, pathname và search (`tests/auth-confirm-route.test.ts:78-98`). Pass ở `r2-test-verbose.log:224-232` |
| 3 | Đã sửa | `lib/google-calendar.ts:605-617`. Có test hành vi tranh chấp `google-calendar-sync.test.ts:387-426` (pass, log:197). Kind `disconnected` không đặt `needsReauth` là hợp lý vì người dùng chủ động ngắt |
| 4 | Đã sửa | `tests/forgot-password-ui.test.tsx`: liên kết "Quên mật khẩu?" → `/forgot-password`, ô email có nhãn, `required`, `type=email`, `invalid_link` hiện thông báo cố định, mã lạ không hiện alert và không in lại chuỗi. 8/8 pass |
| 5 | Đã sửa | `README.md:161,175,179,182`. Mẫu email chuyển sang `{{ .SiteURL }}`, đồng thời giải quyết vấn đề nêu ở mục 2 phần "Cần làm rõ" của vòng 1 (liên kết hỏng khi rơi về Site URL) |

## Cần làm rõ
1. **`.env.example`**: như vòng 1, không ai đọc được file này. Người dùng cần tự xác nhận file có `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`. Tôi không trừ điểm.
2. **Liên kết recovery tạo phiên đầy đủ** (mục 3 phần "Cần làm rõ" vòng 1): rủi ro đã giảm vì luôn đi tới `/reset-password`, nhưng người nhận email vẫn có phiên mà không cần đặt mật khẩu mới. Đây là bản chất của Supabase. Người dùng cần chấp nhận điều này.
3. **Token Google lưu dạng văn bản thuần, cột token đọc được qua REST bằng phiên của chính chủ** (mục 4 vòng 1): thiết kế có từ trước task, chưa đổi. Cần người dùng chốt.
4. **Cấu hình Supabase thật** (Redirect URLs, mẫu `{{ .SiteURL }}`): chưa được thử với project thật, README đã ghi rõ (`README.md:186`).
5. **`removeTodoFromGoogleCalendarIfLinked`**: nếu xoá Todo đúng lúc ngắt liên kết, hàm trả về `{ ok: false, error: "Kết nối Google Calendar đã được ngắt…" }` (`lib/google-calendar.ts:815-822`). Todo vẫn được xoá và thông báo đúng sự thật. Tôi chỉ ghi nhận, không coi là lỗi.

File liên quan:
- /home/vylt/Documents/Agent-project/todo-app/app/auth/confirm/route.ts
- /home/vylt/Documents/Agent-project/todo-app/app/forgot-password/actions.ts
- /home/vylt/Documents/Agent-project/todo-app/lib/google-calendar.ts
- /home/vylt/Documents/Agent-project/todo-app/tests/auth-confirm-route.test.ts
- /home/vylt/Documents/Agent-project/todo-app/tests/google-calendar-sync.test.ts
- /home/vylt/Documents/Agent-project/todo-app/tests/helpers/fake-supabase.ts
- /home/vylt/Documents/Agent-project/todo-app/tests/forgot-password-ui.test.tsx
- /home/vylt/Documents/Agent-project/todo-app/README.md
