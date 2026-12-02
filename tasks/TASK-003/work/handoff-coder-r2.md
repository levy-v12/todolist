# Bàn giao coder — TASK-003 — vòng 2

## Hạng mục
Sửa lỗi vòng 1 thuộc phần code (hạng mục 1 và 3 trong plan.md): open redirect ở `/auth/confirm`, ghi token vào kết nối vừa ngắt, test giao diện "Quên mật khẩu".

## Đã làm
| File | Thay đổi | Lý do |
|---|---|---|
| `todo-app/app/auth/confirm/route.ts` | Xoá `safeNext` và `DEFAULT_NEXT`. Bỏ qua mọi `next`; xác minh thành công luôn chuyển tới `/reset-password` (hằng `RESET_PATH`, dòng 4 và 32) của chính origin. Lỗi vẫn về `/forgot-password?error=invalid_link` | Mục 1, quyết định của agent tổng |
| `todo-app/app/forgot-password/actions.ts` | `redirectTo` đổi thành `<origin>/auth/confirm` (dòng 31), bỏ `?next=...` | Hệ quả của việc bỏ `next` |
| `todo-app/lib/google-calendar.ts` | `refreshAndStoreToken` (khoảng dòng 601-618): lệnh update thêm `.eq("enabled", true).select("user_id")`; nếu không ghi được dòng nào (và không có lỗi DB) thì ném `GoogleApiError("disconnected")`. Thêm kind `disconnected` + thông báo cố định "Kết nối Google Calendar đã được ngắt. Đồng bộ đã dừng." (dòng 55, 71). Lỗi này không phải lỗi từng sự kiện nên làm dừng cả lượt, `needsReauth` không đặt | Mục 3, AC-05 |
| `todo-app/tests/auth-confirm-route.test.ts` | Thay test "next trỏ ra ngoài" bằng bảng 11 giá trị `next` (có `/\t/evil.example`, `/\n/...`, `/\r/...`, `/\t\\evil.example`, URL tuyệt đối, `//`, `/\`, `/trang-khac`, `/`); assert origin = origin app, pathname = `/reset-password`, search rỗng. Xoá test "next nội thành được giữ" (dòng cũ 92-95) vì hành vi đó bị loại theo quyết định | Mục 2 |
| `todo-app/tests/forgot-password-action.test.ts` | 3 assert `redirectTo` đổi sang giá trị chính xác mới `.../auth/confirm` | Mục 1 (R6: assert chính xác, không nới) |
| `todo-app/tests/google-calendar-sync.test.ts` | Thêm describe "refresh token: tranh chấp với ngắt liên kết" gồm 2 test | Mục 3 |
| `todo-app/tests/helpers/fake-supabase.ts` | Lệnh update trên bảng connections giờ chỉ ghi khi dòng khớp bộ lọc (trước đây bỏ qua bộ lọc). Cần để mô phỏng đúng Postgres; ngoài danh sách file nêu tên nhưng nằm trong `tests/` | Mục 3 (không thể test tranh chấp nếu fake bỏ qua `.eq`) |
| `todo-app/tests/forgot-password-ui.test.tsx` (mới) | 8 test render | Mục 4 |

Lưu ý về mục "xoá test": test "next là đường dẫn nội bộ khác: được giữ" khẳng định hành vi mà agent tổng quyết định bỏ. Đã thay bằng ca `/trang-khac` và `/` trong bảng mới (assert ngược lại: bị bỏ qua). Không xoá để cho pass; nếu agent tổng coi đây là sai thì báo lại.

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở | Test kiểm chứng |
|---|---|---|
| AC-B2 (liên kết xác nhận chỉ vào luồng đặt lại, không chuyển hướng ra ngoài) | `app/auth/confirm/route.ts:4,32`; `app/forgot-password/actions.ts:31` | `auth-confirm-route.test.ts` bảng "next=%j bị bỏ qua"; `forgot-password-action.test.ts` 2 test đầu |
| AC-B6 (giao diện quên mật khẩu) | `app/login/page.tsx:19`, `app/forgot-password/page.tsx` (không đổi) | `forgot-password-ui.test.tsx` |
| AC-05 (sau khi ngắt không còn request đồng bộ mới) | `lib/google-calendar.ts` ~601-618 | `google-calendar-sync.test.ts`: "ngắt liên kết giữa lúc làm mới..." và "lệnh ghi token sau refresh có điều kiện enabled=true"; test cũ "sau khi ngắt: đồng bộ không gửi request nào" vẫn pass |

## Xử lý danh sách cần sửa (từ vòng 2)
| Mục | Đã sửa thế nào | Ở đâu |
|---|---|---|
| 1 | Bỏ hẳn `next`, xoá `safeNext`, luôn chuyển `/reset-password` | `route.ts:4,32`; test: `auth-confirm-route.test.ts:78-97` |
| 2 | Thêm 4 ca tab/LF/CR cùng các ca khác, assert origin + pathname + search | `auth-confirm-route.test.ts:78-97` |
| 3 | Update có `.eq("enabled", true)`; 0 dòng được ghi thì ném `disconnected`, lượt đồng bộ dừng, không gọi Calendar | `google-calendar.ts` ~601-618; test `google-calendar-sync.test.ts:386-` (kịch bản: fetch token xong thì dòng bị tắt; assert chỉ 1 request tới Google, không token mới trong dòng, không ghi Todo, `needsReauth` undefined). Đã kiểm chứng: gỡ bản sửa thì 2 test này fail |
| 4 | Test render: liên kết `/login` trỏ `/forgot-password`; ô email có nhãn, type email, required; `error=invalid_link` hiện đúng thông báo cố định; mã lạ (`<b>lạ</b>`, `mã_lạ`, `constructor`, `__proto__`, `toString`) không hiện alert và không in lại chuỗi | `forgot-password-ui.test.tsx` |

## Tự kiểm
- AC đáp ứng ở file:dòng: đạt, xem bảng trên.
- `git status` chỉ có file trong phạm vi: chưa kiểm riêng, working tree vòng 1 còn nhiều file chưa commit; vòng này chỉ sửa các file trong bảng "Đã làm". `tests/helpers/fake-supabase.ts` là file ngoài danh sách nêu tên (xem lý do).
- Test kiểm chứng hành vi: đạt (mục 3 đã chứng minh fail trên code cũ; mục 1-2 bảng test cũ giữ `/trang-khac` và không có ca tab/CR/LF nên code cũ không qua được bảng mới).
- Test, lint, build đã chạy: đạt, xem bảng dưới.
- Code tạm, log debug, TODO: không có.
- Danh sách cần sửa: cả 4 mục đã xử lý.

## Lệnh đã chạy
| Lệnh | Kết quả |
|---|---|
| `npm run build` (trong todo-app) | Thành công; có route `ƒ /auth/confirm`, `/forgot-password` |
| `npm test` | 21 file, 319 test, tất cả pass |
| `npm run lint` | Không có cảnh báo hay lỗi, exit 0 |

## Bị chặn / Chưa làm được
Không có. Phần README và `.env*` để doc-editor/người dùng.

## Việc cho doc-editor (cấu hình Supabase)
- Mẫu email "Reset Password" mới: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
- Vì app giờ gửi `redirectTo = <origin>/auth/confirm` (không còn `?next=`), Redirect URL cần khai báo trong Supabase (Authentication, URL Configuration): `<origin>/auth/confirm` cho từng origin (ví dụ `http://localhost:3000/auth/confirm` và domain Vercel production `https://<domain>/auth/confirm`), hoặc dạng wildcard `<origin>/**`. Bỏ mục cũ có `?next=/reset-password` nếu đã khai báo. Site URL phải đúng origin triển khai vì mẫu email dùng `{{ .SiteURL }}`.
- Route `/auth/confirm` chỉ nhận `token_hash` + `type=recovery`, bỏ qua `next` và `code`.

## Câu hỏi
- Có chấp nhận việc thêm kind lỗi `disconnected` (thông báo riêng, không đặt `needsReauth`) thay vì dùng `invalid_grant`? Chọn vậy vì người dùng chủ động ngắt nên không nên bắt "liên kết lại".

## Phát hiện thêm ngoài phạm vi
- `refreshAndStoreToken` vẫn bỏ qua lỗi DB khi ghi token (`writeErr`): token chỉ dùng cho lượt này và lần sau sẽ refresh lại, nên không nghiêm trọng.
