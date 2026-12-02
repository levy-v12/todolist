# Trạng thái — TASK-003
Yêu cầu: tasks/TASK-003/request.md
Nhánh: task/TASK-003
Commit gốc: f5c694e3ad3857df5faf32f05fe67e4a607159d2
Vòng hiện tại: 3
| Vòng | Cổng máy | Điểm | Kết quả | Ghi chú |
|---|---|---|---|---|
| 1 | PASS (304/304 test) | 85/100 | FAIL | Lỗi chặn B1, B6: open redirect ở `/auth/confirm` qua tham số `next` (AC-B2). Xem `review-r1.md` |
| 2 | PASS (319/319 test) | 99/100 | PASS | Không lỗi chặn. Còn 1 mục "nên sửa" (test kiểm chi tiết cài đặt). Xem `review-r2.md` |
| 3 | PASS (327/327 test) | 97/100 | PASS | Mở lại ngày 2026-11-27 vì lỗi khi chạy với Google thật: COOP của accounts.google.com làm `popup.closed` sai và mất `window.opener`. Không lỗi chặn. Còn 1 mục "phải sửa" về test (kiểm origin rỗng) và 2 mục "nên sửa". Hết số vòng. Xem `review-r3.md` |

## Ghi chú đầu vào

- File yêu cầu ghi "Mã task: TASK-002" nhưng tên file là `TASK-003.md`. Theo quy ước của luồng (mã task = tên file), dùng TASK-003.
- Repo `todo-app/` (repo git riêng) sạch tại commit gốc; không cần commit mốc. Các thay đổi "chưa commit" chỉ nằm ở repo ngoài `Agent-project`, không đụng tới.
- Commit gốc đã có sẵn một bản Google Calendar (toggle Cài đặt, route connect/callback, đồng bộ, chế độ demo).
- Yêu cầu không có mục "Tùy chọn": áp dụng mặc định không commit (R9), không thêm thư viện (R11).
