# Bàn giao doc-editor — TASK-003 — vòng 2

## Hạng mục
Hạng mục 2 "README của app": sửa theo bản chấm vòng 1 (mục 5) và đồng bộ với code vòng 2 của coder.

## Đã làm
| File | Thay đổi | Đối chiếu với code ở |
|---|---|---|
| `todo-app/README.md:161` | Quy tắc `/auth/confirm`: thành công luôn chuyển tới `/reset-password` của chính origin, bỏ qua mọi `next` | `app/auth/confirm/route.ts:4,32` (`RESET_PATH`, không đọc `next`) |
| `todo-app/README.md:175` | `redirectTo` là `<origin của request>/auth/confirm`, không có tham số; bỏ mục khai báo cũ có `?next=` và gợi ý ký tự đại diện | `app/forgot-password/actions.ts:31` |
| `todo-app/README.md:176-182` | Mẫu email "Reset Password" đổi thành `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`. Ghi rõ Site URL phải đúng miền app (localhost khi dev, miền Vercel khi deploy). Bỏ `{{ .RedirectTo }}` và câu về `next` mặc định | `route.ts:21-32` (chỉ đọc `token_hash`, `type=recovery`) |
| `todo-app/README.md:305` | Thêm một câu: ngắt liên kết đúng lúc làm mới token thì token mới không lưu, lượt đồng bộ dừng, báo thông báo cố định, không đặt `needs_reauth` | `lib/google-calendar.ts:55,71,613,616` |

Các chỗ khác đã soát, không cần sửa: dòng 20, 147, 155, 163, 184, 186 và 321 (mục "Quên mật khẩu", "Đăng ký", "Deploy") vẫn khớp. Dòng 321 nhắc "sửa mẫu email như ở mục Quên mật khẩu" nên tự khớp.

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở |
|---|---|
| AC-09 (README mô tả đúng luồng, cấu hình, hành vi) | `README.md:149-186` (mục "Quên mật khẩu"), `:305`, đã đối chiếu code ở bảng trên |
| AC-B7 (README khớp code sau sửa, không còn mô tả `next`/`RedirectTo` cũ) | `README.md:161,175,176-182`. Grep `next=`, `RedirectTo` chỉ còn dòng 161 và 175 nhắc để nói rõ "bỏ qua" hoặc "bỏ mục cũ" |

## Xử lý danh sách cần sửa (từ vòng 2)
| Mục | Đã sửa thế nào | Ở đâu |
|---|---|---|
| 5 | Bỏ `next`: ghi "luôn chuyển tới `/reset-password`"; sửa phần `redirectTo`/`?next=` và mẫu email cho khớp code | `README.md:161`, `:175`, `:176-182` (dòng 175 và 182 cũ nay là 175 và 176-182) |

## Tự kiểm
- AC đáp ứng ở file:dòng: đạt, xem bảng trên.
- Câu mô tả hành vi đã đối chiếu code: đạt, đọc `route.ts`, `actions.ts`, `google-calendar.ts` thật (không chỉ bản bàn giao của coder).
- Ví dụ, tên hàm, đường dẫn có thật: đạt (`app/auth/confirm/route.ts`, `app/forgot-password/actions.ts`, `lib/google-calendar.ts`, `/reset-password`, `/forgot-password`).
- Liên kết nội bộ: đạt, README không thêm liên kết mới; tham chiếu mục "Quên mật khẩu" và "Chạy test với mock" còn tồn tại.
- Tìm hết chỗ nhắc cùng thông tin: đạt, grep `next=|RedirectTo|ConfirmationURL|\`next\`` trên README.
- `git status` chỉ có file trong phạm vi: tôi chỉ sửa `todo-app/README.md` và file bàn giao này; chưa chạy `git status` (không có công cụ shell). Working tree còn nhiều file khác từ coder và vòng 1.
- Danh sách cần sửa: mục 5 đã xử lý.

## Bị chặn / Chưa làm được
Không có.

## Câu hỏi
Không có.

## Phát hiện thêm ngoài phạm vi
- README vẫn ghi (dòng 186) rằng luồng email chưa được thử với Supabase thật; tôi giữ nguyên, không khẳng định điều chưa kiểm chứng. Mẫu `{{ .SiteURL }}` cũng chưa thử thật.
- Điều kiện Redirect URLs: README nói khai báo `<origin>/auth/confirm`. Với mẫu dùng `{{ .SiteURL }}`, Supabase có thể không dùng `redirectTo` trong liên kết, nhưng chưa kiểm chứng nên không viết thêm.
