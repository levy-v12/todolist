# Bàn giao coder — TASK-003 — vòng 1 (hạng mục 3)

## Hạng mục
Hạng mục 3: Quên mật khẩu qua liên kết email, nút mắt ẩn/hiện mật khẩu, test.

## Đã làm
| File (trong todo-app/) | Thay đổi | Lý do |
|---|---|---|
| app/auth-form.tsx | Thêm `PasswordField` (nút mắt), `ForgotPasswordForm`, `ResetPasswordForm`, `StateMessages`; `AuthForm` dùng `PasswordField` (giữ id/name/htmlFor/autoComplete) | AC-B1, B3, B5 |
| app/auth-page.tsx | Thêm prop `guestOnly` (mặc định true); false thì kiểm phiên bằng getUser, không có phiên thì về /forgot-password | /reset-password cần phiên |
| app/login/page.tsx | Thêm liên kết "Quên mật khẩu?" | AC-B1 |
| app/icons.tsx | Chỉ thêm `EyeIcon`, `EyeOffIcon` | AC-B5 |
| app/forgot-password/page.tsx, actions.ts (mới) | Trang + Server Action `requestPasswordReset` | AC-B1 |
| app/auth/confirm/route.ts (mới) | Route GET xác nhận liên kết | AC-B2 |
| app/reset-password/page.tsx, actions.ts (mới) | Trang + Server Action `updatePassword` | AC-B3 |
| lib/supabase/auth-routes.ts | Thêm "/forgot-password" vào AUTH_PAGES, `CONFIRM_ROUTE` luôn cho đi tiếp | AC-B4 |
| tests/auth-routes.test.ts | Chỉ THÊM một khối describe (test cũ giữ nguyên) | AC-B4, B6 |
| tests/forgot-password-action.test.ts, reset-password-action.test.ts, auth-confirm-route.test.ts, password-field.test.tsx (mới) | Test với Supabase mock | AC-B6 |

lib/supabase/proxy.ts KHÔNG phải sửa (đã dùng authRedirectTarget). app/register/ không sửa (dùng AuthForm nên tự có nút mắt). Không thêm thư viện.

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở | Test kiểm chứng |
|---|---|---|
| AC-B1 | app/login/page.tsx:19-21; app/forgot-password/actions.ts:23-48 (email rỗng :26, rate limit/lỗi :31-39, thông báo trung tính :47); form có label tại app/auth-form.tsx (ForgotPasswordForm); nút gửi `disabled={pending}` | forgot-password-action.test.ts: "email hợp lệ…", "thông báo giống nhau cho mọi email…", "email rỗng…", "giới hạn tần suất…", "lỗi gửi khác…", "ném lỗi mạng…", "dùng x-forwarded-host…" |
| AC-B2 | app/auth/confirm/route.ts:7 (safeNext), :31-52 (verifyOtp chỉ với type=recovery, lỗi/thiếu tham số -> /forgot-password?error=invalid_link); app/forgot-password/page.tsx map mã lỗi sang thông báo cố định | auth-confirm-route.test.ts: thành công, "loại … không phải recovery" (6 loại), "thiếu tham số", "Supabase báo lỗi", "Supabase ném lỗi", "next trỏ ra ngoài" (5 giá trị), "next nội bộ", "tham số code không được hỗ trợ" |
| AC-B3 | app/reset-password/actions.ts (rỗng, <6 ký tự, không khớp, getUser, updateUser, ánh xạ weak_password/same_password, redirect("/")); app/auth-page.tsx:41-48 (kiểm phiên phía server); form hai ô app/auth-form.tsx (ResetPasswordForm) | reset-password-action.test.ts: 8 test (thành công, không khớp, quá ngắn, để trống, chưa có phiên, weak_password, lỗi khác, lỗi mạng) |
| AC-B4 | lib/supabase/auth-routes.ts:2,5,12 | auth-routes.test.ts khối "authRedirectTarget: quên / đặt lại mật khẩu" (4 test) cùng 4 test cũ giữ pass |
| AC-B5 | app/auth-form.tsx:16-66 (type="button" :47, aria-label :49, aria-pressed :50, focus-visible class, mặc định ẩn); dùng ở AuthForm (login, register) và 2 ô trong ResetPasswordForm | password-field.test.tsx: 4 test (đổi ẩn/hiện, type=button không gửi form, giữ id/name/autocomplete, hai ô độc lập) |
| AC-B6 | Các file test nêu trên; không file "use client" nào import Supabase (grep sạch); package.json không đổi | Xem mục lệnh |

Bàn phím: nút là `<button>` thật nên Tab/Enter/Space hoạt động. Test jsdom không mô phỏng được `:focus-visible`, chỉ kiểm lớp CSS có mặt qua đọc code.

## Tự kiểm
- AC đáp ứng ở đâu: đạt, bảng trên.
- git status chỉ file trong phạm vi: đạt. Các file khác trong `git status` (google-calendar, reminders, repeat, todo-*, actions.ts, page.tsx, migrations...) là của hạng mục 1, không đụng.
- Hành vi mới có test: đạt (bảng trên).
- Lệnh đã chạy: đạt, xem dưới.
- Code tạm/log/TODO: không còn.

## Lệnh đã chạy
| Lệnh | Kết quả |
|---|---|
| `npm run build` | Thành công. Route có `/auth/confirm` (ƒ), `/forgot-password`, `/reset-password` (◐). Lần đầu lỗi do (a) kiểu `redirectType` và (b) searchParams ngoài Suspense: đã sửa |
| `npm test` | 20 file, 304 test pass (gồm test hạng mục 1) |
| `npm run lint` | Không lỗi, không cảnh báo |

## Bị chặn / Chưa làm được
- Route xác nhận KHÔNG hỗ trợ tham số `code` (PKCE). Lý do: `exchangeCodeForSession` trả `redirectType` lúc chạy (auth-js GoTrueClient.js ~dòng 1651) nhưng kiểu TypeScript không khai báo, nên không kiểm chứng chắc chắn được liên kết là recovery. Theo thiết kế đã chốt: chỉ hỗ trợ `token_hash`. Hệ quả: BẮT BUỘC sửa mẫu email "Reset Password" trong Supabase; mẫu mặc định (`{{ .ConfirmationURL }}`) sẽ không chạy, người dùng nhận thông báo liên kết không hợp lệ và về /forgot-password. Chỉ làm một thay đổi nhỏ trong route cũng đủ cho `code` nếu agent tổng cho phép khai báo kiểu.
- Việc người đã đăng nhập mở /forgot-password bị chuyển về "/", đúng thiết kế.
- Chưa thử với Supabase thật (R12).

## Câu hỏi
- R16: không có điểm mơ hồ chặn việc. Một lựa chọn cần xác nhận: /reset-password khi chưa đăng nhập bị proxy chuyển về /login (đúng AC-B4 "bị chuyển đi"), không phải /forgot-password. Link hết hạn thì người dùng đi qua /forgot-password?error=invalid_link nên vẫn thấy thông báo.

## Thông tin cho doc-editor (README)
- Route xác nhận: `GET /auth/confirm` (file app/auth/confirm/route.ts).
- redirectTo app gửi cho Supabase: `<origin của request>/auth/confirm?next=/reset-password` (origin lấy từ `x-forwarded-host`/`host` và `x-forwarded-proto`; localhost dùng http, còn lại https).
- Cấu hình Supabase Dashboard: Authentication > URL Configuration > Redirect URLs thêm `http://localhost:3000/auth/confirm` và `https://<tên-miền-vercel>/auth/confirm` (có thể dùng wildcard `/**` nếu cần khớp query `?next=`). Site URL đặt đúng miền.
- Mẫu email "Reset Password" (Authentication > Email Templates), liên kết phải là:
  `<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery">Đặt lại mật khẩu</a>`
  (`{{ .RedirectTo }}` đã chứa `?next=/reset-password`, nên nối bằng `&`. Nếu muốn tránh phụ thuộc: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`, khi đó next mặc định /reset-password.)
- Mật khẩu tối thiểu 6 ký tự; nút mắt ở đăng nhập, đăng ký, đặt lại (hai ô).

## Phát hiện thêm ngoài phạm vi
- Next cảnh báo: bỏ qua /home/vylt/Documents/Agent-project/package-lock.json vì ngoài repo (cần `turbopack.root`). Không thuộc task.
- Lỗi "use server": file actions không được export hằng số, nên các hằng số trong actions mới để private.
