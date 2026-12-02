# 06 SRS — Phiên bản 1: trạng thái, ưu tiên, danh mục, thời hạn, lọc, sắp xếp, dashboard

| Trường | Giá trị |
|--------|---------|
| Feature | Phạm vi phiên bản 1 của app Todo: ba trạng thái, mức ưu tiên, danh mục, ngày bắt đầu và ngày hết hạn, lọc theo trạng thái và ưu tiên, sắp xếp, dashboard. |
| ID | SRS-TASKV1 |
| Date | 02/12/2026, múi giờ Asia/Saigon. |
| Status | Code trên nhánh `task/TASK-004` (gốc `25a4c15`), chưa commit. Chỉ kiểm bằng test mock; chưa chạy migration trên Supabase thật và chưa kiểm trên trình duyệt thật. |
| Version | 1.0 |
| Module | Todo / Trang chủ |
| Written by | Claude. Người đọc chính là BA, dev và Tester. |

Nguồn đối chiếu: repo `todo-app/`, nhánh `task/TASK-004`, commit gốc `25a4c15` cộng thay đổi chưa commit. SRS [01-tai-khoan.md](01-tai-khoan.md) và [02-todo.md](02-todo.md). Đường dẫn file tính từ `todo-app/`. Code là nguồn đúng; chỗ khác với tài liệu này được ghi ở mục 15.1.

## 0. Phạm vi phiên bản 1 và hiện trạng

| Nhóm | Yêu cầu | Hiện trạng (code) | Đặc tả ở |
|------|---------|-------------------|----------|
| Authentication | Đăng ký, đăng nhập, đăng xuất | Đã có | 01 (SRS-AUTH), giữ nguyên |
| Task Management | Thêm, sửa, xoá, xem | Đã có | 02 (SRS-TODO), bổ sung trường mới ở tài liệu này |
| Task Status | Cần làm, Đang làm, Hoàn thành | Đã có: cột `status` (migration 8) | Tài liệu này |
| Priority | Thấp, Trung bình, Cao | Đã có; để trống được (D1) | Tài liệu này |
| Category | Công việc, Cá nhân, Học tập | Đã có; để trống được (D1) | Tài liệu này |
| Deadline | Ngày bắt đầu, ngày hết hạn | Đã có: `start_at`, `due_at` (nhãn "Hạn") | Tài liệu này |
| Search | Tìm kiếm công việc | Đã có (02 FR-05), kết hợp với lọc | Giữ nguyên |
| Filter | Theo trạng thái, độ ưu tiên | Đã có: hàng lọc dưới thanh tìm kiếm | Tài liệu này |
| Sort | Theo ngày, mức độ ưu tiên | Đã có: 5 lựa chọn | Tài liệu này |
| Dashboard | Tổng số, hoàn thành, đang thực hiện, cần làm, quá hạn | Đã có: 5 thẻ | Tài liệu này |

## 1. Business Context & Objectives — Bối cảnh và mục tiêu

Người dùng cần phân loại việc theo tiến độ, mức quan trọng và lĩnh vực, đặt khoảng thời gian làm, rồi lọc, sắp xếp và xem tổng quan để biết việc nào cần làm trước.

| Thuật ngữ | Ý nghĩa |
|-----------|---------|
| Công việc / task | Một dòng trong `public.todos` (02 gọi là Todo / note). |
| Trạng thái | `status`: `todo` "Cần làm", `in_progress` "Đang làm", `completed` "Hoàn thành". |
| Ưu tiên | `priority`: `low` "Thấp", `medium` "Trung bình", `high` "Cao". Có thể để trống (`null`, D1). |
| Danh mục | `category`: `work` "Công việc", `personal` "Cá nhân", `study` "Học tập". Có thể để trống (`null`, D1). |
| Ngày bắt đầu | `start_at`, cột mới. Nhãn giao diện "Bắt đầu". |
| Ngày hết hạn | `due_at`, cột đã có; nhãn giao diện đổi từ "Ngày giờ hẹn" thành "Hạn". |
| Quá hạn | `due_at` < thời điểm hiện tại và `status` ≠ `completed` (D2). |

## 2. Scope of Work — Phạm vi

**Trong phạm vi:** thêm cột `status`, `priority`, `category`, `start_at` và chuyển dữ liệu cũ; ô nhập các trường này trong hộp "Thêm note mới" và "Chi tiết task"; nhãn hiển thị trên thẻ; bộ lọc trạng thái và ưu tiên; bộ sắp xếp; khối dashboard; cập nhật Tab, sidebar và checkbox cho ba trạng thái.

**Ngoài phạm vi:** thay đổi luồng tài khoản (01); lọc theo danh mục (D3 câu 7); danh mục do người dùng tự tạo; biểu đồ; thông báo quá hạn; thay đổi cách đồng bộ Google Calendar (03), trừ điều nêu ở BR-12.

## 3. Actors — Vai trò

Giữ như 02 mục 3: người dùng đã đăng nhập chỉ thao tác trên công việc của mình; khách bị chuyển sang `/login`.

## 4. Preconditions — Điều kiện

* Đã đăng nhập (01). Đã chạy 7 migration hiện có, rồi chạy migration `20260108000000_todos_status_priority_category_start.sql` (migration thứ 8).
* Dữ liệu thử: một tài khoản có ít nhất 9 công việc phủ đủ 3 trạng thái × 3 ưu tiên × 3 danh mục, có việc có và không có `start_at`/`due_at`, có việc quá hạn.

## 5. User Interface — Giao diện và luồng thao tác

| Vùng | Thay đổi |
|------|----------|
| Dashboard (đầu trang `/`, phía trên thanh công cụ "Quản lý Todo Note") | Năm thẻ số: "Tổng số", "Hoàn thành", "Đang thực hiện", "Cần làm", "Quá hạn". Dưới thẻ có dòng "Hoàn thành {x}%". |
| Sidebar | Còn "Tất cả note" và "Hôm nay", kèm số đếm. Bỏ "Đang làm", "Đã xong" (chuyển sang ô lọc trạng thái). Khối "Tiến độ" hiện "Hoàn thành {x}/{y} ghi chú" theo số liệu dashboard (FR-19). |
| Thanh công cụ | Ô "Tìm kiếm note..." ở hàng trên. Ngay dưới là hàng lọc: ô chọn "Trạng thái" (Tất cả / Cần làm / Đang làm / Hoàn thành), "Ưu tiên" (Tất cả / Cao / Trung bình / Thấp), "Sắp xếp" (5 lựa chọn, FR-12). Nút "Xoá bộ lọc" hiện khi có tìm kiếm hoặc bộ lọc khác "Tất cả". Tiêu đề thanh công cụ hiện số công việc sau lọc. |
| Hộp "Thêm note mới" | Ô chọn "Trạng thái" (mặc định "Cần làm"), "Ưu tiên" và "Danh mục" (có "Không chọn"); ô "Ngày bắt đầu (tuỳ chọn)"; ô "Ngày giờ hẹn" đổi thành "Hạn (tuỳ chọn)". |
| Hộp "Chi tiết task" | Các ô như hộp thêm. Nhãn hiển thị "Hạn", "Bắt đầu", "Ngày giờ tạo". Nút đổi thành "Đánh dấu hoàn thành" hoặc "Đánh dấu chưa hoàn thành". |
| Thẻ công việc (Grid, List, Lịch, Tab) | Nhãn trạng thái (Cần làm, Đang làm, Hoàn thành). Nhãn ưu tiên có màu (Cao đỏ, Trung bình vàng, Thấp xám), chỉ hiện khi có. Nhãn danh mục, chỉ hiện khi có. "Bắt đầu: dd/mm/yyyy HH:mm" và "Hạn: dd/mm/yyyy HH:mm", chỉ hiện khi có. Nhãn "Quá hạn" khi đúng định nghĩa mục 1. Dòng "Tạo: dd/mm/yyyy HH:mm" luôn hiện. |
| Tab | Các tab: "Tất cả", "Cần làm", "Đang làm", "Hoàn thành", "Hôm nay", kèm số đếm. Tab lọc trên kết quả sau FR-09 (FR-10). |
| Checkbox trên thẻ | Tick: `status` → `completed`. Bỏ tick: `status` → `todo`. Công việc `completed` vẫn gạch ngang, chữ xám như 02 FR-13. |

## 6. Functional Requirements — Yêu cầu chức năng

| Mã | Yêu cầu |
|----|---------|
| FR-01 | Công việc mới có `status = todo` (mặc định của DB). `priority` và `category` là `null` nếu người dùng không chọn (D1). |
| FR-02 | `addTodo(prevState, formData)` và `updateTodoDetails(formData)` nhận thêm `status`, `priority`, `category`, `start_at`; kiểm theo BR-01 đến BR-05 trước khi ghi. |
| FR-03 | `updateTodoDetails` không nhận một trong bốn trường trên thì giữ nguyên cột đó (cùng cách 02 FR-18). Nhận nhưng rỗng: `priority`, `category`, `start_at` thành `null`; `status` rỗng giữ nguyên. |
| FR-04 | Action mới `setTodoStatus(formData)` nhận `id`, `status` và đổi trạng thái. Checkbox trên thẻ và nút trong "Chi tiết task" gọi action này thay cho `setTodoDone`. `setTodoDone` còn trong `app/actions.ts` nhưng UI không gọi. |
| FR-05 | Mọi thao tác ghi `status` đồng thời ghi `is_done = (status = completed)`: `addTodo`, `updateTodoDetails`, `setTodoStatus`, `setTodoDone`. |
| FR-06 | `/` (`app/page.tsx`) select thêm `status`, `priority`, `category`, `start_at`. Mức thử lại ít cột (02 FR-03) không có cột mới: `status` suy ra từ `is_done` (`getTodoStatus`), `priority`, `category`, `start_at` là `null`. |
| FR-07 | Bộ lọc trạng thái (`filterByStatusAndPriority`) giữ lại công việc có `status` bằng giá trị chọn; "Tất cả" không lọc. |
| FR-08 | Bộ lọc ưu tiên giữ lại công việc có `priority` bằng giá trị chọn; "Tất cả" không lọc. Chọn một mức thì loại công việc không có ưu tiên (D1). |
| FR-09 | Thứ tự áp dụng (`applyTodoView`): sidebar ("Tất cả"/"Hôm nay") → tìm kiếm (02 FR-05) → trạng thái → ưu tiên → sắp xếp. Các điều kiện lọc kết hợp bằng VÀ. |
| FR-10 | Grid, List, Lịch và Tab cùng dùng kết quả của FR-09. Tab lọc thêm theo tab đang chọn (`filterByTab`) và đếm trên kết quả đó. Điều này thay 02 FR-07 (Tab bỏ qua sidebar). |
| FR-11 | Tiêu đề thanh công cụ hiện số công việc sau lọc. Kết quả rỗng ở Grid/List thì hiện "Không có công việc phù hợp." và "Thử thay đổi bộ lọc hoặc xoá từ khoá tìm kiếm.", kèm nút "Xoá bộ lọc" nếu đang lọc. |
| FR-12 | Sắp xếp (`sortTodos`) có 5 lựa chọn: "Mới tạo nhất" (mặc định, `created_at` giảm), "Cũ nhất" (`created_at` tăng), "Hạn gần nhất" (`due_at` tăng), "Ngày bắt đầu sớm nhất" (`start_at` tăng), "Ưu tiên cao nhất" (Cao → Trung bình → Thấp → không có ưu tiên). |
| FR-13 | Khi sắp theo ngày, công việc không có ngày đó xếp cuối. Khi bằng nhau, xếp tiếp theo `created_at` giảm dần. Sắp theo ưu tiên, bằng nhau thì xếp theo `due_at` tăng (rỗng cuối) rồi `created_at` giảm. |
| FR-14 | Lịch vẫn nhóm theo ngày hiển thị (02); Lịch nhận danh sách đã qua FR-09 và đã sắp xếp, nên thứ tự trong khung "Note ngày …" theo sắp xếp. |
| FR-15 | Lựa chọn lọc và sắp xếp giữ khi đổi dạng xem; tải lại trang thì về mặc định. |
| FR-16 | Dashboard (`getDashboardStats`) đếm trên toàn bộ công việc của người dùng, không phụ thuộc bộ lọc, tìm kiếm hay sidebar. "Tổng số" = Cần làm + Đang thực hiện + Hoàn thành. "Quá hạn" theo D2: `due_at` < thời điểm hiện tại và `status` ≠ `completed`; việc không có hạn không bao giờ quá hạn. |
| FR-17 | Tỉ lệ hoàn thành = Hoàn thành / Tổng số × 100, làm tròn xuống số nguyên; Tổng số = 0 thì hiện 0%. |
| FR-18 | Dashboard và số đếm Tab cập nhật ngay sau thêm, sửa, xoá, đổi trạng thái (sau khi `/` làm mới). |
| FR-19 | Khối "Tiến độ" ở sidebar dùng cùng số liệu với dashboard ("Hoàn thành {Hoàn thành}/{Tổng số} ghi chú"). |

## 7. Non-functional Requirements — Yêu cầu phi chức năng

* Giữ mọi ràng buộc của 02 mục 7 và quy ước trong `PROJECT.md`: truy vấn Supabase chỉ ở server, RLS theo `user_id = auth.uid()`, không lấy `user_id` từ form.
* Lọc, tìm kiếm, sắp xếp chạy phía client trên danh sách đã tải; với 500 công việc, đổi lọc hoặc sắp xếp hiển thị xong dưới 200 ms trên máy dev (mục tiêu, chưa đo; xem 15.1).
* Nhãn ưu tiên không chỉ dựa vào màu: luôn kèm chữ.
* Mọi câu chữ hiển thị bằng tiếng Việt.

## 8. Activity Diagram — Luồng lọc và sắp xếp

1. Người dùng mở `/`. Server trả toàn bộ công việc kèm cột mới.
2. Dashboard tính số liệu từ toàn bộ danh sách (FR-16).
3. Người dùng chọn sidebar, nhập tìm kiếm, chọn trạng thái, ưu tiên, sắp xếp.
4. App áp dụng theo thứ tự FR-09, rồi hiển thị theo dạng xem hiện tại.
5. Kết quả rỗng thì hiện thông báo FR-11. Bấm "Xoá bộ lọc" thì sidebar về "Tất cả", ô tìm kiếm rỗng, trạng thái và ưu tiên về "Tất cả"; sắp xếp giữ nguyên.

## 9. Business Rules — Quy tắc nghiệp vụ

| Mã | Quy tắc |
|----|---------|
| BR-01 | `status` chỉ nhận `todo`, `in_progress`, `completed`. DB: `not null default 'todo'` + `check`. |
| BR-02 | `priority` chỉ nhận `low`, `medium`, `high`, hoặc rỗng (`null`). DB: cho phép `null`, không có mặc định, `check` (D1). |
| BR-03 | `category` chỉ nhận `work`, `personal`, `study`, hoặc rỗng (`null`). DB: cho phép `null`, không có mặc định, `check` (D1). |
| BR-04 | `start_at` tuỳ chọn; rỗng = `null`; chuỗi không parse được bị từ chối; lưu ISO UTC (cùng quy tắc `due_at`, 02 BR-02). |
| BR-05 | Có cả hai thì `start_at` ≤ `due_at`. Kiểm ở server (`validateDateRange`) và bằng `check` trong DB. Thông báo: "Ngày bắt đầu phải trước hoặc bằng hạn." |
| BR-06 | Chuyển dữ liệu cũ: `is_done = true` → `status = completed`; `is_done = false` → `status = todo`; `priority`, `category`, `start_at` = `null` (D1). |
| BR-07 | `is_done` luôn bằng `(status = 'completed')` sau mọi lần ghi (FR-05). |
| BR-08 | Trạng thái đổi tự do giữa ba giá trị, không bắt buộc theo thứ tự. Bỏ đánh dấu hoàn thành đưa về "Cần làm" (D3 câu 5). |
| BR-09 | Thứ tự ưu tiên khi sắp xếp: `high` = 3, `medium` = 2, `low` = 1; không có ưu tiên = 0, xếp sau "Thấp" (D1). |
| BR-10 | Quá hạn tính theo giờ trình duyệt tại lúc hiển thị (`isOverdue`); công việc `completed` và công việc không có hạn không bao giờ quá hạn. |
| BR-11 | Grant `update` của vai trò `authenticated` mở thêm cho `status`, `priority`, `category`, `start_at` (nối tiếp 02 BR-13). RLS giữ nguyên. |
| BR-12 | Đồng bộ Google Calendar (03) giữ nguyên: sự kiện bắt đầu tại `due_at`, dài 1 giờ. `start_at` không gửi sang Google ở phiên bản 1. |

## 10. Acceptance Criteria — Tiêu chí chấp nhận

| Mã | Given — Điều kiện | When — Thao tác | Then — Kết quả mong đợi |
|----|-------------------|-----------------|-------------------------|
| AC-01 | Hộp thêm mở. | Chỉ nhập tiêu đề, "Lưu note". | Công việc mới có nhãn "Cần làm", không có nhãn ưu tiên và danh mục. |
| AC-02 | Hộp thêm mở. | Chọn "Đang làm", "Cao", "Học tập", lưu. | Thẻ hiện đúng ba nhãn; dashboard "Đang thực hiện" tăng 1. |
| AC-03 | Hộp thêm mở. | Ngày bắt đầu sau Hạn, lưu. | Hiện "Ngày bắt đầu phải trước hoặc bằng hạn.", không có dòng mới. |
| AC-04 | Có công việc "Đang làm". | Tick checkbox. | Nhãn "Hoàn thành", gạch ngang; "Hoàn thành" tăng 1, "Đang thực hiện" giảm 1. |
| AC-05 | Có công việc "Hoàn thành". | Bỏ tick. | Nhãn "Cần làm". |
| AC-06 | Có việc đủ 3 trạng thái. | Chọn "Trạng thái: Đang làm". | Chỉ còn việc "Đang làm"; dashboard không đổi. |
| AC-07 | Đang lọc "Đang làm". | Chọn thêm "Ưu tiên: Cao". | Chỉ còn việc vừa "Đang làm" vừa "Cao". |
| AC-08 | Có việc tiêu đề chứa "báo cáo" ở nhiều ưu tiên. | Tìm "báo cáo", lọc "Cao". | Chỉ còn việc chứa "báo cáo" và ưu tiên "Cao". |
| AC-09 | Lọc ra rỗng. | Bấm "Xoá bộ lọc". | Hiện lại đủ danh sách; sắp xếp giữ nguyên. |
| AC-10 | Có việc ưu tiên khác nhau. | Chọn "Ưu tiên cao nhất". | Thứ tự Cao → Trung bình → Thấp → không có ưu tiên; bằng nhau theo FR-13. |
| AC-11 | Có việc có và không có Hạn. | Chọn "Hạn gần nhất". | Việc có Hạn xếp tăng dần, việc không Hạn ở cuối. |
| AC-12 | 10 việc: 5 hoàn thành, 3 đang làm, 2 cần làm. | Mở `/`. | Dashboard: Tổng số 10, Hoàn thành 5, Đang thực hiện 3, Cần làm 2, Quá hạn = số việc có hạn đã qua và chưa hoàn thành (D2), "Hoàn thành 50%". |
| AC-13 | Chưa có việc nào. | Mở `/`. | Dashboard toàn 0, "Hoàn thành 0%". |
| AC-14 | Việc "Cần làm" có Hạn đã qua. | Mở `/`. | Thẻ hiện nhãn "Quá hạn". Đánh dấu hoàn thành thì nhãn mất. |
| AC-15 | DB có dữ liệu trước migration. | Chạy migration. | `is_done = true` thành "Hoàn thành", còn lại "Cần làm"; ưu tiên và danh mục là `null` (D1), không hiện nhãn. |
| AC-16 | Tài khoản 2. | Gọi `setTodoStatus` với id việc của tài khoản 1. | Báo "Không thể hoàn tất thao tác…", việc không đổi. |
| AC-17 | Gửi trực tiếp Server Action. | `priority = urgent`. | Hiện "Mức ưu tiên không hợp lệ.", không ghi. |

## 11. Messages — Câu chữ hiển thị

| Ngữ cảnh | Câu chữ |
|----------|---------|
| Trạng thái sai | Trạng thái không hợp lệ. |
| Ưu tiên sai | Mức ưu tiên không hợp lệ. |
| Danh mục sai | Danh mục không hợp lệ. |
| Ngày bắt đầu sai | Ngày bắt đầu không hợp lệ. |
| Bắt đầu sau hạn | Ngày bắt đầu phải trước hoặc bằng hạn. |
| Lọc rỗng | Không có công việc phù hợp. / Thử thay đổi bộ lọc hoặc xoá từ khoá tìm kiếm. |
| Nhãn trạng thái | Cần làm · Đang làm · Hoàn thành |
| Nhãn ưu tiên | Thấp · Trung bình · Cao |
| Nhãn danh mục | Công việc · Cá nhân · Học tập |
| Nhãn thời hạn | Bắt đầu: dd/mm/yyyy HH:mm · Hạn: dd/mm/yyyy HH:mm · Quá hạn |
| Dashboard | Tổng số · Hoàn thành · Đang thực hiện · Cần làm · Quá hạn · Hoàn thành {x}% |
| Lỗi chung, không có quyền | Giữ câu chữ của 02 mục 11. |

## 12. Permission Matrix — Ma trận quyền

| Thao tác | Chủ công việc | Người dùng khác | Khách |
|----------|---------------|-----------------|-------|
| Xem, lọc, sắp xếp, dashboard | Có | Không thấy | Chuyển `/login` |
| Đặt/đổi trạng thái, ưu tiên, danh mục, ngày | Có | Không (0 dòng → báo lỗi, 02 FR-23) | Không |

## 13. API cho Tester

| Server Action | Trường mới | Ghi chú |
|---------------|-----------|---------|
| `addTodo(prevState, formData)` | `status`, `priority`, `category`, `start_at` | Rỗng → mặc định `status = todo`; `priority`, `category`, `start_at` = `null`. |
| `updateTodoDetails(formData)` | như trên | Không gửi trường → giữ nguyên (FR-03). `status` rỗng giữ nguyên. |
| `setTodoStatus(formData)` (mới) | `id`, `status` | Checkbox và nút trong "Chi tiết task" gọi action này. `status` sai → "Trạng thái không hợp lệ.". |
| `setTodoDone(formData)` | `id`, `is_done` | Còn trong code, UI không gọi. Ghi cả `status` tương ứng (FR-05, D3 câu 9). |

Thứ tự kiểm trong `addTodo` (đã đối chiếu với code): tiêu đề → `start_at` → `due_at` → BR-05 → `status` → `priority` → `category` → tệp → lặp → nhắc nhở → phiên.

Cột mới của `public.todos` (migration `20260108000000_todos_status_priority_category_start.sql`):

| Cột | Kiểu | Ràng buộc / mặc định |
|-----|------|----------------------|
| `status` | text | not null, mặc định `'todo'`, check ba giá trị |
| `priority` | text | null được, không mặc định, check ba giá trị hoặc null |
| `category` | text | null được, không mặc định, check ba giá trị hoặc null |
| `start_at` | timestamptz | null được; check `start_at <= due_at` khi có cả hai |

## 14. Test Cases — Ca kiểm thử

| Mã | Loại | Nội dung | Trace |
|----|------|----------|-------|
| TC-01 | Unit | Kiểm hợp lệ `status`, `priority`, `category`: giá trị đúng, sai, rỗng, khác hoa thường. | BR-01–03 |
| TC-02 | Unit | `start_at` rỗng, sai định dạng, hợp lệ; `start_at` > `due_at` bị từ chối, bằng nhau được nhận. | BR-04, BR-05 |
| TC-03 | Unit | `addTodo` không gửi trường mới → giá trị mặc định. | FR-01 |
| TC-04 | Unit | `updateTodoDetails` không gửi trường mới → cột giữ nguyên. | FR-03 |
| TC-05 | Unit | `setTodoStatus` ghi đúng `status` và `is_done`. | FR-04, FR-05, BR-07 |
| TC-06 | Unit | `setTodoStatus` với id người khác → 0 dòng → lỗi. | AC-16 |
| TC-07 | Unit | Hàm lọc: từng trạng thái, từng ưu tiên, kết hợp với tìm kiếm và "Hôm nay". | FR-07–09 |
| TC-08 | Unit | Hàm sắp xếp: 5 lựa chọn, giá trị rỗng xếp cuối, quy tắc bằng nhau. | FR-12, FR-13, BR-09 |
| TC-09 | Unit | Số liệu dashboard: rỗng, chỉ một trạng thái, hỗn hợp; tỉ lệ làm tròn xuống. | FR-16, FR-17 |
| TC-10 | Unit | Quá hạn: hạn đã qua/chưa qua, không hạn, đã hoàn thành. | BR-10 |
| TC-11 | UI | Hộp thêm và chi tiết có đủ ô mới; lưu xong thẻ hiện đúng nhãn. | AC-01, AC-02 |
| TC-12 | UI | Checkbox tick/bỏ tick đổi trạng thái và số dashboard. | AC-04, AC-05 |
| TC-13 | UI | Lọc rỗng hiện thông báo và "Xoá bộ lọc". | AC-09, FR-11 |
| TC-14 | UI | Đổi dạng xem giữ lọc và sắp xếp; Tab đếm đúng theo trạng thái. | FR-10, FR-15 |
| TC-15 | Migration | Migration chuyển dữ liệu cũ đúng BR-06, có `check` và grant đúng BR-11. | AC-15 |

Test đã viết (mock, nhánh `task/TASK-004`): TC-01, TC-02 trong `tests/todo-fields.test.ts`; TC-03 đến TC-06 trong `tests/todo-v1-actions.test.ts`; TC-07 đến TC-10 và D1, D2 trong `tests/todo-views-v1.test.ts`; TC-11 đến TC-14 trong `tests/todo-workspace-v1.test.tsx`; TC-15 trong `tests/migration-v1.test.ts` (chỉ kiểm nội dung file SQL).

## 15. Giới hạn đã biết và Quyết định đã chốt

### 15.1. Giới hạn

* Lọc và sắp xếp chạy trên client với toàn bộ danh sách; chưa phân trang.
* `is_done` được giữ song song với `status` để không phải sửa lại đồng bộ Google (03) trong phiên bản 1.
* Chưa kiểm với Supabase thật; test dùng mock theo `PROJECT.md`. Migration `20260108000000` chưa chạy trên Postgres thật, TC-15 chỉ kiểm nội dung file SQL bằng văn bản.
* Chưa kiểm trên trình duyệt thật.
* Hàng lọc (Trạng thái, Ưu tiên, Sắp xếp) nằm thành hàng riêng ngay dưới thanh tìm kiếm, không cùng hàng với ô tìm kiếm (khác mục 5 mô tả "sau ô tìm kiếm").
* Số "Quá hạn" trên dashboard tính lại khi danh sách đổi, không tự cập nhật theo đồng hồ khi không có thao tác nào.
* Tab đang chọn trong dạng xem Tab không giữ khi đổi sang dạng xem khác (FR-15 chỉ yêu cầu giữ lọc và sắp xếp).
* Ngưỡng 500 công việc / 200 ms (mục 7) chưa đo.

### 15.2. Quyết định đã chốt (02/12/2026)

| # | Câu hỏi | Quyết định | Ở mục |
|---|---------|------------|-------|
| 1 | Giá trị mặc định của ưu tiên và danh mục? Danh mục có được để trống không? | Để trống (`null`), không có mặc định. Form có "Không chọn". Việc không có ưu tiên hoặc danh mục thì không hiện nhãn đó. Lọc một mức ưu tiên thì loại việc không có ưu tiên (D1). | FR-01, FR-08, BR-02, BR-03, BR-06, BR-09 |
| 2 | "Sắp xếp theo ngày" là ngày nào? | Theo ngày tạo (`created_at`), hạn (`due_at`) hoặc ngày bắt đầu (`start_at`), đúng FR-12. | FR-12, FR-13 |
| 3 | Bỏ "Đang làm"/"Đã xong" ở sidebar và chuyển sang ô lọc trạng thái? | Có. | Mục 5 |
| 4 | Tab có áp dụng bộ lọc sidebar không? Đổi so với 02 FR-07. | Có. | FR-10 |
| 5 | Bỏ tick checkbox về "Cần làm" hay "Đang làm"? | Cần làm. | FR-04, BR-08 |
| 6 | Dashboard đặt ở đâu `/`? Có thẻ "Cần làm" và "Quá hạn" không? | Đầu `/`, phía trên thanh công cụ. Có 5 thẻ: "Tổng số", "Hoàn thành", "Đang thực hiện", "Cần làm", "Quá hạn". "Quá hạn" đếm việc có `due_at` < hiện tại và `status` ≠ `completed`. Việc không có hạn không bao giờ quá hạn; trên thẻ chỉ hiện ngày tạo (D2). | Mục 5, FR-16, AC-12 |
| 7 | Có cần lọc theo danh mục không? | Không ở phiên bản 1. | Mục 2 |
| 8 | Có gửi `start_at` sang Google Calendar không? | Không (BR-12). | BR-12 |
| 9 | Giữ hay bỏ `setTodoDone` và cột `is_done`? | Giữ cả hai; ghi đồng bộ theo `status` (FR-05). | FR-05, mục 13 |
| 10 | Ngưỡng hiệu năng 500 việc / 200 ms có phù hợp? | Có, là mục tiêu. Chưa đo (mục 15.1). | Mục 7 |

## 16. Change Log — Lịch sử thay đổi

| Phiên bản | Ngày | Người cập nhật | Nội dung |
|-----------|------|----------------|----------|
| 0.1 | 02/12/2026, Asia/Saigon. | Claude. | Bản đặc tả đích phiên bản 1 trước khi code: 19 FR, 12 BR, 17 AC, 15 TC, 10 câu hỏi mở. |
| 1.0 | 02/12/2026, Asia/Saigon. | Claude. | Cập nhật theo code nhánh `task/TASK-004` (gốc `25a4c15`) và D1–D2 của TASK-004: bỏ mặc định ưu tiên/danh mục; dashboard 5 thẻ có "Quá hạn"; 15.2 thành bảng quyết định đã chốt; thêm 15.1 chỗ code khác tài liệu; 19 FR, 12 BR, 17 AC, 15 TC, 10 quyết định. |
