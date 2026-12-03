# Yêu cầu: Phiên bản 1 — trạng thái, ưu tiên, danh mục, thời hạn, lọc, sắp xếp, dashboard

Mã task: TASK-004

## Mục tiêu

Hoàn thành phiên bản 1 của app Todo theo `docs/srs/06-cong-viec-v1.md` (SRS-TASKV1): ba trạng thái, mức ưu tiên, danh mục, ngày bắt đầu và hạn, lọc theo trạng thái và ưu tiên, sắp xếp, dashboard. Đăng ký/đăng nhập/đăng xuất, thêm/sửa/xoá/xem và tìm kiếm đã có, giữ nguyên hành vi.

## Loại việc

Tính năng mới / viết test / sửa tài liệu

## Phạm vi được sửa

- `todo-app/` (mọi file, trừ `.env*` và `.gitignore`)
- `docs/srs/06-cong-viec-v1.md`, `docs/srs/02-todo.md`, `docs/srs/README.md`

## Quyết định đã chốt (thay phần tương ứng trong SRS 06)

| # | Quyết định | Thay cho |
|---|---|---|
| D1 | `priority` và `category` được để trống (`null`), không có giá trị mặc định. Form có lựa chọn "Không chọn". Việc không có ưu tiên/danh mục thì không hiện nhãn đó. Lọc một mức ưu tiên cụ thể thì loại việc không có ưu tiên. Sắp "Ưu tiên cao nhất" xếp việc không có ưu tiên sau "Thấp". Migration để `priority`, `category` của dữ liệu cũ là `null`. `status` vẫn mặc định `todo`. | FR-01, FR-06, BR-02, BR-03, BR-06, AC-01, AC-15 |
| D2 | Dashboard có 5 thẻ: "Tổng số", "Hoàn thành", "Đang thực hiện", "Cần làm", "Quá hạn". "Quá hạn" đếm việc có `due_at` < hiện tại và `status` ≠ `completed`. Việc không có hạn không bao giờ quá hạn và trên thẻ chỉ hiện ngày tạo. | Mục 5 (dashboard), FR-16, AC-12, 15.2 câu 6 |
| D3 | Các câu 2–5, 7–10 ở mục 15.2 chốt theo đề xuất trong SRS 06. | 15.2 |

## Không được làm

- Không đọc, tạo, sửa `.env*` (trừ `.env.example`), không sửa `.gitignore`.
- Không gọi Supabase hay Google thật; test dùng mock. Không gọi Supabase từ trình duyệt; không import client Supabase trong file `"use client"`. Không dùng `service_role`, `@supabase/auth-helpers-nextjs`.
- Không đổi hành vi đăng nhập/đăng ký/đăng xuất, quên mật khẩu, đồng bộ Google Calendar (trừ BR-12 của SRS 06).
- Không sửa hay xoá migration cũ; thêm migration mới.
- Không thêm thư viện.

## Tiêu chí nghiệm thu

- AC1: Đáp ứng FR-01 đến FR-19 và BR-01 đến BR-12 của SRS 06, đã điều chỉnh theo D1, D2, D3.
- AC2: Đáp ứng AC-01 đến AC-17 của SRS 06; AC-01 đọc là "việc mới có nhãn 'Cần làm', không có nhãn ưu tiên và danh mục"; AC-12 thêm "Quá hạn" đúng theo dữ liệu; AC-15 đọc là ưu tiên và danh mục `null`.
- AC3: Có migration mới thêm `status`, `priority`, `category`, `start_at` kèm `check`, chuyển dữ liệu cũ theo BR-06 + D1, mở grant update theo BR-11. RLS không đổi.
- AC4: Có test mock cho TC-01 đến TC-15 của SRS 06, cộng test cho D1 (để trống, lọc, sắp) và D2 (đếm Quá hạn). Test cũ vẫn pass, không xoá hay nới assert.
- AC5: `npm run build`, `npm test`, `npm run lint` trong `todo-app/` đều pass.
- AC6: `todo-app/README.md` mô tả trường mới, lọc, sắp xếp, dashboard và migration mới. `docs/srs/06-cong-viec-v1.md` cập nhật theo code thật và D1–D2 (bỏ câu hỏi đã chốt, Status, Change Log). `docs/srs/02-todo.md` sửa các chỗ bị thay (FR-07, bộ lọc sidebar, Tab, checkbox) và thêm Change Log. `docs/srs/README.md` cập nhật mô tả dòng 06.

## Tài liệu tham khảo

- `docs/srs/06-cong-viec-v1.md`, `docs/srs/02-todo.md`, `docs/srs/01-tai-khoan.md`, `docs/srs/03-google-calendar.md`

## Tùy chọn

- Cho phép commit: không
- Cho phép thêm thư viện: không
