# SRS của app Todo

Mỗi tính năng một file, viết theo `docs/templates/SRS-mau.md`. Code trong `todo-app/` là nguồn đúng; thay đổi hành vi thì sửa SRS cùng lúc với code và test, và thêm một dòng vào mục 16 Change Log (R17).

| File | ID | Nội dung |
|---|---|---|
| [01-tai-khoan.md](01-tai-khoan.md) | SRS-AUTH | Đăng ký, đăng nhập, đăng xuất, quên và đặt lại mật khẩu, nút ẩn/hiện mật khẩu, chuyển hướng |
| [02-todo.md](02-todo.md) | SRS-TODO | Tạo, xem, sửa, xoá, hoàn thành Todo; ngày giờ, lặp lại, ghi chú, tệp đính kèm, các dạng xem |
| [03-google-calendar.md](03-google-calendar.md) | SRS-GCAL | Liên kết Google Calendar, đồng bộ sự kiện, nhắc nhở theo Todo |
| [06-cong-viec-v1.md](06-cong-viec-v1.md) | SRS-TASKV1 | Phiên bản 1: 3 trạng thái, ưu tiên, danh mục, ngày bắt đầu/hạn, lọc, sắp xếp, dashboard |

Việc chưa làm và câu hỏi mở nằm ở mục 15 của từng file. Các ý của bản nháp cũ chưa có trong code được liệt kê ở mục 15.2 của `02-todo.md`.
