# Kế hoạch — TASK-003

Hai hạng mục, chạy nối tiếp vì tài liệu phụ thuộc vào code.

| # | Hạng mục | Agent | File được sửa | AC |
|---|---|---|---|---|
| 1 | Hoàn thiện liên kết Google Calendar, nhắc nhở theo Todo, test | `coder` | Mọi file trong `todo-app/` trừ `README.md` và các file `.env*` (riêng `.env.example` được sửa nếu thực sự cần) | AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08 |
| 2 | README của app | `doc-editor` | `todo-app/README.md` | AC-09 |

## Bổ sung phạm vi do người dùng yêu cầu (2026-11-27)

Người dùng yêu cầu thêm "quên mật khẩu" và "nút mắt ẩn/hiện mật khẩu", và chọn **gộp vào TASK-003** dù đã được báo là file yêu cầu (mục 4, dòng 38) đang ghi "không làm chức năng quên mật khẩu". Quyết định này của người dùng thay cho riêng vế đó của điều cấm. Vế "không đăng nhập ứng dụng bằng OAuth hoặc magic link" (và AC-07 dòng cuối) vẫn giữ nguyên. Agent tổng không sửa file yêu cầu (R4, R14); người dùng cần tự cập nhật file nếu muốn file khớp.

| # | Hạng mục | Agent | File được sửa | AC |
|---|---|---|---|---|
| 3 | Quên mật khẩu qua liên kết email, nút mắt ẩn/hiện mật khẩu, test | `coder` | Trong `todo-app/`: `app/auth-form.tsx`, `app/auth-page.tsx`, `app/login/`, `app/register/`, `app/icons.tsx`, trang và route mới cho quên/đặt lại mật khẩu, `lib/supabase/auth-routes.ts`, `lib/supabase/proxy.ts`, test liên quan. Không đụng file Google Calendar của hạng mục 1, `README.md`, `.env*` | AC-B1 đến AC-B6 |

Hạng mục 2 (`doc-editor`) chạy sau cùng và thêm AC-B7. Thứ tự: 1 (xong) → 3 → 2.

Tiêu chí bổ sung (người dùng chốt: kiểu "liên kết trong email"; nút mắt ở mọi ô mật khẩu):

- AC-B1: Trang đăng nhập có liên kết "Quên mật khẩu?" dẫn tới `/forgot-password`. Trang này có form một ô email có nhãn; gửi bằng Server Action gọi Supabase gửi email đặt lại mật khẩu. Dù email có tồn tại hay không, trang hiện cùng một thông báo trung tính (không lộ email nào đã đăng ký). Email rỗng hoặc lỗi gửi (gồm giới hạn tần suất) hiện thông báo tiếng Việt.
- AC-B2: Có route phía server nhận liên kết trong email, xác minh với Supabase và tạo phiên, rồi chuyển tới `/reset-password`. Route chỉ chấp nhận loại `recovery` (không trở thành đường đăng nhập bằng magic link), chỉ chuyển hướng tới đường dẫn nội bộ của app, liên kết sai hoặc hết hạn thì chuyển về `/forgot-password` kèm thông báo lỗi.
- AC-B3: `/reset-password` chỉ dùng được khi có phiên; form gồm mật khẩu mới và nhập lại, kiểm tra hai ô khớp nhau và độ dài tối thiểu, cập nhật mật khẩu qua Server Action, thành công thì chuyển về `/`. Lỗi hiện bằng tiếng Việt.
- AC-B4: Người chưa đăng nhập vào được `/forgot-password` và route xác nhận mà không bị đẩy về `/login`; chưa đăng nhập vào `/reset-password` thì bị chuyển đi. Hành vi chuyển hướng sẵn có của `/`, `/login`, `/register` không đổi.
- AC-B5: Mọi ô mật khẩu (đăng nhập, đăng ký, đặt lại mật khẩu) có nút mắt đổi giữa ẩn và hiện. Nút là `type="button"` (không gửi form), có `aria-label` tiếng Việt đổi theo trạng thái và `aria-pressed`, dùng được bằng bàn phím, có `:focus-visible`. Mặc định là ẩn.
- AC-B6: Có test với Supabase được mock cho: action gửi email (hợp lệ, rỗng, lỗi, thông báo trung tính), route xác nhận (thành công, sai loại, thiếu tham số, Supabase báo lỗi, `next` trỏ ra ngoài), action đặt mật khẩu (thành công, không khớp, quá ngắn, chưa có phiên, Supabase lỗi), quy tắc chuyển hướng mới, và nút mắt (đổi `type` của ô, không gửi form). Build, test, lint pass. Không file `"use client"` nào import client Supabase; không thêm thư viện.
- AC-B7 (`doc-editor`): README mô tả luồng quên mật khẩu, cấu hình cần làm trong Supabase Dashboard (Redirect URL, mẫu email "Reset Password" đúng với route đã làm), và nút ẩn/hiện mật khẩu.

## Quyết định người dùng đã xác nhận (2026-11-26)

1. **Code có sẵn:** giữ và hoàn thiện bản Google Calendar đã có ở commit gốc, gỡ hẳn "chế độ demo".
2. **Nhắc nhở:** thêm cài đặt nhắc nhở theo từng Todo (Tắt / đúng giờ / trước 5, 10, 30 phút / 1 giờ / 1 ngày), ánh xạ sang `reminders.overrides` dạng popup của Google.
3. **Phạm vi đồng bộ:** giữ hành vi hiện tại: đồng bộ cả Todo cũ và mới có ngày giờ; sửa Todo thì cập nhật sự kiện; xoá Todo hoặc bỏ ngày giờ thì xoá sự kiện tương ứng. Câu cấm "không sửa, xoá, đánh dấu hoàn thành Todo" hiểu là task này không thêm hay đổi các chức năng đó, không gỡ chức năng đang có.

## Mặc định agent tổng áp dụng (yêu cầu để ngỏ)

- Ngắt liên kết: giữ nguyên sự kiện đã tạo (mặc định của yêu cầu, mục 5.5).
- Điều kiện tạo sự kiện: Todo có `due_at`; sự kiện bắt đầu tại `due_at`, dài 1 giờ (quy tắc sẵn có). Todo không có `due_at` thì không tạo sự kiện.
- Không thêm thư viện (không có mục "Tùy chọn"): gọi Google bằng `fetch`.
- Không commit.

## Ghi chú

- Không chia nhỏ hạng mục 1: nhắc nhở, đồng bộ, token và UI Cài đặt dùng chung `lib/google-calendar.ts` và `app/actions.ts`.
- Quyền của khung chặn đọc mọi file `.env.*`, kể cả `.env.example`. Nếu `coder` không sửa được file này thì ghi vào bàn giao, không tìm cách lách.
- `tester` chạy thêm một lượt build và test với các biến Supabase và Google đặt rỗng để chứng minh không phụ thuộc `.env.local` và không gọi dịch vụ thật.
