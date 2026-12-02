# 02 SRS — Todo: trang chủ và không gian làm việc

| Trường | Giá trị |
|--------|---------|
| Feature | Trang chủ `/` và không gian làm việc Todo: tạo, xem, sửa, xoá, hoàn thành, ngày giờ hẹn, lặp lại, ghi chú rich text, tệp đính kèm, các dạng xem. |
| ID | SRS-TODO |
| Date | 02/12/2026, múi giờ Asia/Saigon. |
| Status | Code trên nhánh `task/TASK-004` (gốc `25a4c15`), chưa commit; chỉ kiểm bằng test mock. Một số mục đã đổi theo phiên bản 1, xem 06. |
| Version | 1.1 |
| Module | Todo / Trang chủ |
| Written by | Claude. Người đọc chính là BA và Tester. |

Nguồn đối chiếu: repo `todo-app/`, nhánh `task/TASK-004`, commit gốc `25a4c15` cộng thay đổi chưa commit. Code là nguồn đúng khi khác tài liệu cũ. Đăng nhập/đăng ký xem [01-tai-khoan.md](01-tai-khoan.md); Google Calendar và nhắc nhở xem [03-google-calendar.md](03-google-calendar.md).

## 1. Business Context & Objectives — Bối cảnh và mục tiêu

Người dùng đã đăng nhập quản lý danh sách việc riêng, kèm ghi chú, tệp đính kèm và ngày giờ hẹn.

| Thuật ngữ | Ý nghĩa |
|-----------|---------|
| Todo / note / task | Một dòng trong bảng `public.todos`; giao diện gọi lẫn "note", "task", "công việc". |
| Ngày hiển thị | `due_at` nếu có, nếu không thì `created_at`; dùng cho bộ lọc "Hôm nay" và Lịch. |

## 2. Scope of Work — Phạm vi

**Trong phạm vi:** trang `/`, bộ lọc, tìm kiếm, bốn dạng xem (Lịch, Grid, List, Tab), hộp "Thêm note mới", hộp "Chi tiết task", sửa tiêu đề tại chỗ, xoá, hoàn thành, `due_at`, `repeat_rule` (phía server), nội dung rich text, tệp đính kèm, trạng thái rỗng và lỗi.

**Ngoài phạm vi:** đăng nhập/đăng ký/đăng xuất (01); liên kết, đồng bộ Google Calendar, ánh xạ nhắc nhở và hộp Cài đặt (03).

## 3. Actors — Vai trò

| Vai trò | Khả năng |
|---------|----------|
| Người dùng đã đăng nhập | Toàn quyền trên Todo và tệp đính kèm của chính mình. |
| Người dùng đã đăng nhập khác | Không đọc, sửa, xoá được Todo hay tệp của người khác. |
| Khách chưa đăng nhập | Bị chuyển sang `/login`; vai trò `anon` không có quyền nào trên `todos`. |

## 4. Preconditions — Điều kiện

* Đã đăng nhập (xem 01); có ít nhất hai tài khoản thử; đã chạy đủ 8 migration trong `supabase/migrations/` theo thứ tự (README), gồm bucket `note-attachments`. Migration thứ 8 thêm trạng thái, ưu tiên, danh mục, ngày bắt đầu (xem 06).

## 5. User Interface — Giao diện và luồng thao tác

| Vùng | Thành phần |
|------|-----------|
| Sidebar | Bộ lọc "Tất cả note", "Hôm nay" kèm số đếm (06 mục 5); khối "Tiến độ" (thanh %, "Hoàn thành {done}/{all} ghi chú"); nút thu gọn (desktop) hoặc menu trượt (mobile); khối tài khoản (avatar + email) ở cuối, bấm mở menu "Đăng xuất" (01). |
| Header và thanh công cụ | Tên bộ lọc đang chọn + số Todo sau lọc; ô "Tìm kiếm note..."; dạng xem "Lịch", "Grid", "List", "Tab" (mặc định Grid); nút "Thêm note". |
| Thẻ Todo (Grid/List) | Checkbox; tiêu đề (bấm mở chi tiết); trích 2 dòng nội dung; nhãn "Bắt đầu: dd/mm/yyyy HH:mm", "Hạn: dd/mm/yyyy HH:mm", "Quá hạn", "{n} ảnh", "Google Calendar"; nhãn trạng thái, ưu tiên, danh mục (06 mục 5); "Tạo: …"; nút "Chi tiết", "Sửa", "Xoá". |
| Lịch, Tab | Lưới tháng T2–CN, "Tháng {m}, {yyyy}", tháng trước/sau, "Hôm nay"; ô ngày hiện tối đa 2 Todo + "+{n} khác"; khung "Note ngày dd/mm/yyyy" có nút "Thêm note". Tab: "Tất cả", "Cần làm", "Đang làm", "Hoàn thành", "Hôm nay" kèm số đếm (06 FR-10). |
| Hộp "Thêm note mới" | "Tiêu đề note"; "Nội dung chi tiết" (trình soạn); vùng ảnh đính kèm; "Hạn (tuỳ chọn)" với "Hôm nay 09:00", "Ngày mai 09:00", "Xoá lịch"; "Trạng thái", "Ưu tiên", "Danh mục", "Ngày bắt đầu (tuỳ chọn)" (06 mục 5); "Nhắc nhở (Google Calendar)"; "Huỷ", "Lưu note". |
| Hộp "Chi tiết task" | Hạn, Bắt đầu, ngày giờ tạo; "Tiêu đề task"; "Trạng thái", "Ưu tiên", "Danh mục", "Ngày bắt đầu (tuỳ chọn)"; "Hạn (tuỳ chọn)" + "Xoá ngày giờ"; nhắc nhở; nội dung và ảnh; khối Google Calendar (03); "Đánh dấu hoàn thành"/"Đánh dấu chưa hoàn thành", "Đóng", "Lưu chi tiết" (06 mục 5). |
| Trình soạn | Kiểu khối P/H1–H4/Trích dẫn/Khối mã, kiểu chữ, cỡ chữ 12–32px, B/I/U/S, màu chữ/nền, căn lề, danh sách, kẻ ngang, xoá định dạng, hoàn tác, "Phím tắt"; markdown đầu dòng `#`, `-`, `1.`, `>` + Space. |

## 6. Functional Requirements — Yêu cầu chức năng

| Mã | Yêu cầu |
|----|---------|
| FR-01 | Khách vào `/` bị chuyển sang `/login`. |
| FR-02 | `/` tải mọi Todo của người dùng, sắp `created_at` giảm dần (sắp xếp mặc định, 06 FR-12). |
| FR-03 | Truy vấn đủ cột lỗi thì thử lại với ít cột hơn (2 mức); cả ba lỗi thì hiện lỗi tải. |
| FR-04 | Sidebar chỉ có "Tất cả note" (không lọc) và "Hôm nay" (ngày hiển thị = hôm nay, giờ trình duyệt). Bộ lọc "Đang làm", "Đã xong" đã chuyển sang ô lọc trạng thái (06 mục 5). |
| FR-05 | Tìm kiếm không phân biệt hoa thường, khớp tiêu đề hoặc văn bản thuần của nội dung. |
| FR-06 | Grid, List và Lịch dùng danh sách sau bộ lọc sidebar và tìm kiếm. |
| FR-07 | Tab áp dụng bộ lọc sidebar, tìm kiếm, trạng thái, ưu tiên, sắp xếp (06 FR-09), rồi lọc theo tab (06 FR-10). |
| FR-08 | Lịch nhóm Todo theo ngày hiển thị; chọn ngày thì hiện danh sách của ngày đó. |
| FR-09 | "Thêm note" trong Lịch mở hộp thêm với ngày giờ hẹn điền sẵn `{ngày đã chọn} 09:00`. |
| FR-10 | `addTodo` kiểm dữ liệu, chèn một dòng, làm mới `/` rồi đóng hộp. Các trường mới: 06 FR-02. |
| FR-11 | Thêm lỗi thì hộp giữ mở, hiện lỗi và giữ tiêu đề đã nhập. |
| FR-12 | Ctrl/Cmd + Enter trong trình soạn gửi form thêm hoặc lưu chi tiết. |
| FR-13 | Checkbox hoặc nút trong chi tiết gọi `setTodoStatus` (tick = `completed`, bỏ tick = `todo`); Todo hoàn thành hiện gạch ngang, chữ xám (06 FR-04). |
| FR-14 | "Sửa" mở ô sửa tại chỗ; "Lưu" gọi `updateTodoTitle`; "Huỷ" khôi phục tiêu đề cũ. |
| FR-15 | "Xoá" hỏi xác nhận bằng `window.confirm`; đồng ý thì gọi `deleteTodo`. |
| FR-16 | "Lưu chi tiết" gọi `updateTodoDetails` với tiêu đề, `due_at`, nội dung, tệp đính kèm, trạng thái, ưu tiên, danh mục, `start_at` (06 FR-02). |
| FR-17 | Chi tiết chỉ gửi `reminder_minutes` khi người dùng đổi ô nhắc nhở. |
| FR-18 | `updateTodoDetails` không nhận một trường tuỳ chọn (`content`, `attachments`, `repeat_rule`, `reminder_minutes`) thì giữ nguyên cột đó. |
| FR-19 | `addTodo`/`updateTodoDetails` nhận `repeat_rule` dạng JSON (UI hiện không gửi, xem 15.1). |
| FR-20 | Nội dung HTML được làm sạch ở client và server trước khi lưu. |
| FR-21 | Chọn hoặc kéo thả tệp thì tải lên ngay qua `POST /api/note-attachments`, trước khi lưu Todo. |
| FR-22 | Gỡ tệp khỏi danh sách thì gọi `DELETE /api/note-attachments` ngay. |
| FR-23 | Sửa/xoá/đổi trạng thái/lưu chi tiết tác động 0 dòng thì báo lỗi và làm mới danh sách. |
| FR-24 | Escape đóng hộp trên cùng: liên kết Google, Cài đặt, Chi tiết, Thêm note, menu mobile, menu tài khoản. |

## 7. Non-functional Requirements — Yêu cầu phi chức năng

* Mọi truy vấn Supabase chạy phía server; Server Action không lấy `user_id` từ form và lọc thêm `user_id` ngoài RLS.
* Thông báo lỗi là chuỗi tiếng Việt cố định, không lộ chi tiết nội bộ; nút gửi bị vô hiệu khi đang xử lý ("Đang thêm...", "Đang lưu...").
* Chưa có ngưỡng hiệu năng hay số lượng Todo tối đa.

## 8. Activity Diagram — Luồng tạo Todo

1. Bấm "Thêm note"; nhập tiêu đề, nội dung, hạn, nhắc nhở, trạng thái, ưu tiên, danh mục, ngày bắt đầu (06 mục 5).
2. Chọn tệp (tuỳ chọn): tệp tải lên ngay; lỗi thì hiện dưới vùng ảnh.
3. Bấm "Lưu note" hoặc Ctrl/Cmd + Enter.
4. `addTodo` kiểm lần lượt: tiêu đề → `start_at` → `due_at` → khoảng ngày → `status` → `priority` → `category` → tệp → lặp → nhắc nhở → phiên đăng nhập (06 mục 13); lỗi thì về bước 1 kèm thông báo.
5. Chèn dòng vào `todos`; lỗi thì về bước 1.
6. Có `due_at` thì đồng bộ Google (03); lỗi đồng bộ không huỷ việc tạo.
7. Làm mới `/`, đóng hộp.

## 9. Business Rules — Quy tắc nghiệp vụ

| Mã | Quy tắc | Nguồn |
|----|---------|-------|
| BR-01 | Tiêu đề bỏ khoảng trắng hai đầu, dài 1–200 theo `String.length` (UTF-16); DB kiểm `char_length(btrim(title))` 1–200. | `lib/todos.ts`, migration 1 |
| BR-02 | `due_at` tuỳ chọn; rỗng = `null`; chuỗi không parse được bị từ chối; lưu ISO UTC. | `lib/todos.ts` |
| BR-03 | `id` phải đúng dạng UUID; `is_done` chỉ nhận chuỗi `"true"` hoặc `"false"`. | `lib/todos.ts`, `app/actions.ts` |
| BR-04 | Tần suất lặp: `everyday`, `every_week`, `every_weekday`, `every_month`, `every_year`, `custom`; `enabled` false hoặc rỗng thì lưu `null`. | `lib/repeat.ts` |
| BR-05 | `custom`: `intervalDays` nguyên 1–365 (mặc định 1); `weekdays` nguyên 0–6 (0 = CN), bỏ trùng. | `lib/repeat.ts` |
| BR-06 | Nội dung bị cắt còn 100 000 ký tự rồi làm sạch; chỉ giữ thẻ và style trong danh sách cho phép. | `lib/note-content.ts` |
| BR-07 | Đuôi tệp: jpg, jpeg, png, raw, heic, svg, gif, mp4, mp3, wav; MIME phải khớp đuôi (MIME rỗng thì chấp nhận). | `lib/note-content.ts` |
| BR-08 | Tổng dung lượng tệp của một Todo ≤ 20 MB (20 971 520 byte). | `lib/note-content.ts` |
| BR-09 | Phần tử `attachments` phải có `id`, `name`, `size ≥ 0`, đuôi hợp lệ, `path` không chứa `..`, `url` bắt đầu `/api/note-attachments?`. | `lib/note-content.ts` |
| BR-10 | Tệp lưu ở `{user_id}/{uuid}.{ext}`; route chỉ đọc/xoá đường dẫn bắt đầu bằng `{user_id}/`. | `app/api/note-attachments/route.ts` |
| BR-11 | `reminder_minutes` chỉ nhận `""` (null), 0, 5, 10, 30, 60, 1440. | `lib/reminders.ts` |
| BR-12 | RLS `todos`: select/insert/update/delete chỉ dòng `user_id = auth.uid()`. | migration 1, 2 |
| BR-13 | `anon` không có grant; `authenticated` có select, insert, delete và update chỉ trên `title`, `is_done`, `due_at`, `google_event_id`, `google_event_link`, `content`, `attachments`, `repeat_rule`, `reminder_minutes`, `status`, `priority`, `category`, `start_at`. | migration 3–8 (06 BR-11) |
| BR-14 | RLS Storage `note-attachments`: select/insert/delete khi thư mục đầu = `auth.uid()`. | migration 5 |

## 10. Acceptance Criteria — Tiêu chí chấp nhận

| Mã | Given — Điều kiện | When — Thao tác | Then — Kết quả mong đợi |
|----|-------------------|-----------------|-------------------------|
| AC-01 | Chưa đăng nhập. | Mở `/`. | Chuyển sang `/login`. |
| AC-02 | Đã đăng nhập, chưa có Todo. | Mở `/` ở Grid. | Hiện "Chưa có ghi chú nào". |
| AC-03 | Hộp thêm mở. | Nhập tiêu đề hợp lệ, "Lưu note". | Hộp đóng, Todo mới ở đầu danh sách. |
| AC-04 | Hộp thêm mở. | Lưu với tiêu đề rỗng. | Hiện "Vui lòng nhập tiêu đề công việc.", không có dòng mới. |
| AC-05 | Có Todo chưa xong. | Tick checkbox. | Todo hiện nhãn "Hoàn thành", gạch ngang (06 AC-04). |
| AC-06 | Có Todo. | "Xoá", đồng ý. | Todo biến mất. |
| AC-07 | Có Todo, chưa liên kết Google. | Đổi tiêu đề và ngày giờ trong chi tiết, "Lưu chi tiết". | Hiện "Đã lưu thay đổi chi tiết task.". |
| AC-08 | Todo A của tài khoản 1. | Tài khoản 2 gọi sửa/xoá với id của A. | Báo "Không thể hoàn tất thao tác…", A không đổi. |
| AC-09 | Todo đã gắn 19 MB tệp. | Thêm tệp 2 MB. | Báo lỗi vượt 20 MB, tệp không tải lên. |

## 11. Messages — Câu chữ hiển thị

| Nguyên văn | Khi hiển thị |
|-----------|--------------|
| Đang tải không gian làm việc... | `/` đang tải. |
| Không thể tải danh sách công việc. Vui lòng thử lại. | Cả ba mức truy vấn đều lỗi. |
| Chưa có ghi chú nào / Bắt đầu bằng cách thêm công việc hoặc ghi chú đầu tiên của bạn. | Grid/List, không có Todo nào. |
| Không có công việc phù hợp. / Thử thay đổi bộ lọc hoặc xoá từ khoá tìm kiếm. | Grid/List, lọc ra rỗng; kèm nút "Xoá bộ lọc" nếu đang lọc (06 FR-11). |
| Không có ghi chú nào trong tab này. / Không có ghi chú nào trong ngày {dd/mm/yyyy}. | Tab rỗng / ngày đã chọn trong Lịch rỗng. |
| Vui lòng nhập tiêu đề công việc. / Tiêu đề không được dài quá 200 ký tự. | Tiêu đề rỗng hoặc không phải chuỗi / dài hơn 200. |
| Ngày giờ hẹn không hợp lệ. | `due_at` không parse được. |
| Yêu cầu không hợp lệ. / Công việc không hợp lệ. / Trạng thái công việc không hợp lệ. | Tham số không phải FormData / `id` không phải UUID / `is_done` sai (`setTodoDone`) / `status` sai (`setTodoStatus`, báo "Trạng thái không hợp lệ."). |
| Bạn cần đăng nhập để thêm công việc. / …để cập nhật công việc. / …để sửa công việc. / …để xoá công việc. | Mất phiên khi thêm / đổi trạng thái hoặc lưu chi tiết / sửa tiêu đề / xoá. |
| Không thể thêm công việc. Vui lòng thử lại. / Không thể cập nhật công việc. Vui lòng thử lại. / Không thể sửa công việc. Vui lòng thử lại. / Không thể xoá công việc. Vui lòng thử lại. / Không thể cập nhật chi tiết công việc. | Supabase lỗi khi thêm / đổi trạng thái / sửa tiêu đề / xoá / lưu chi tiết. |
| Không thể hoàn tất thao tác. Công việc có thể đã bị xoá hoặc bạn chưa có quyền thực hiện. | Thao tác tác động 0 dòng. |
| Xoá công việc "{title}"? | Hộp xác nhận khi bấm "Xoá". |
| Có lỗi xảy ra. Vui lòng thử lại. / Không thể kết nối. Vui lòng thử lại. | Thẻ Todo: kết quả lỗi không có thông điệp / Server Action ném lỗi. |
| Đã lưu thay đổi chi tiết task. | Lưu chi tiết thành công, không đồng bộ Google. |
| Cấu hình lặp lại không hợp lệ. / Tần suất lặp lại không hợp lệ. / Số ngày lặp lại phải là số nguyên từ 1 đến 365. / Ngày lặp lại trong tuần không hợp lệ. | `repeat_rule` sai JSON / sai tần suất / sai `intervalDays` / sai `weekdays`. |
| Cài đặt nhắc nhở không hợp lệ. | `reminder_minutes` ngoài danh sách. |
| Tệp "{name}" không đúng định dạng. Chỉ hỗ trợ: JPG, JPEG, PNG, RAW, HEIC, SVG, GIF, MP4, MP3, WAV. / Tổng dung lượng tệp đính kèm trong 1 note không được vượt quá 20 MB. | Chọn tệp sai đuôi/MIME / làm tổng > 20 MB. |
| Danh sách ảnh đính kèm không hợp lệ. / Dữ liệu ảnh đính kèm không hợp lệ. / Thông tin ảnh đính kèm không hợp lệ. / Tổng dung lượng ảnh trong 1 note không được vượt quá 20 MB. | Khi lưu: `attachments` không phải mảng JSON / phần tử không phải object / sai trường / tổng > 20 MB. |
| Không thể tải ảnh lên. Vui lòng thử lại. / Không thể kết nối máy chủ để tải ảnh lên. | Upload lỗi không có thông điệp / lỗi mạng. |

## 12. Permission Matrix — Ma trận quyền

| Hành động | Chủ Todo | Người dùng đăng nhập khác | Khách |
|-----------|----------|---------------------------|-------|
| Xem, tạo Todo | Có, chỉ của mình | Không thấy Todo của người khác | Không (chuyển `/login`) |
| Sửa tiêu đề, chi tiết, trạng thái; xoá | Có | Không (0 dòng) | Không |
| Tải lên / xem / xoá tệp | Có, trong `{user_id}/` | Không (403) | Không (401) |

## 13. API cho Tester

Server Action trong `app/actions.ts`, tham số `FormData`:

| Action | Trường | Thành công | Lỗi |
|--------|--------|-----------|-----|
| `addTodo(prevState, formData)` | `title`, `start_at`, `due_at`, `status`, `priority`, `category`, `content`, `attachments` (JSON), `repeat_rule` (JSON), `reminder_minutes` | `{ successCount: +1 }` | `{ error, title }` |
| `setTodoDone` | `id`, `is_done` (ghi cả `status`, 06 FR-05) | `{ ok: true }` | `{ ok: false, error }` |
| `setTodoStatus` (mới) | `id`, `status` | `{ ok: true }` | `{ ok: false, error }` |
| `updateTodoTitle` | `id`, `title` | `{ ok: true }` | `{ ok: false, error }` |
| `deleteTodo` | `id` | `{ ok: true }` | `{ ok: false, error }` |
| `updateTodoDetails` | `id`, `title`, `due_at`; tuỳ chọn `start_at`, `status`, `priority`, `category`, `content`, `attachments`, `repeat_rule`, `reminder_minutes` | `{ ok: true, warning? }` (`warning` từ Google, 03) | `{ ok: false, error }` |

Route `app/api/note-attachments/route.ts`:

| Method | Tham số | Thành công | Lỗi |
|--------|---------|-----------|-----|
| POST | multipart `files` (nhiều), `existingSize` | 200 `{ attachments: [...] }` | 401 "Bạn cần đăng nhập để tải tệp lên."; 400 "Dữ liệu tải lên không hợp lệ." / "Vui lòng chọn ít nhất một tệp đính kèm." / lỗi định dạng, dung lượng; 500 "Không thể lưu tệp lên Supabase Storage. Hãy kiểm tra bạn đã chạy migration bucket note-attachments." (xoá lại các tệp đã tải trong lượt) |
| GET | `?path=` | 200 nội dung tệp; 206 khi có `Range: bytes=a-b` hợp lệ | 401 "Chưa đăng nhập."; 403 "Đường dẫn không hợp lệ."; 404 "Không tìm thấy tệp." |
| DELETE | `?path=` | 200 `{ ok: true }` | 401 "Chưa đăng nhập."; 403 "Đường dẫn không hợp lệ."; 500 "Không thể xoá tệp đính kèm." |

Bảng `public.todos`:

| Cột | Kiểu | Ràng buộc / mặc định |
|-----|------|----------------------|
| `id` | uuid | khoá chính, `gen_random_uuid()` |
| `user_id` | uuid | not null, mặc định `auth.uid()`, FK `auth.users` on delete cascade |
| `title` | text | not null, `char_length(btrim(title))` 1–200 |
| `is_done` | boolean | not null, mặc định `false` |
| `status`, `priority`, `category`, `start_at` | text, text, text, timestamptz | Cột phiên bản 1, xem 06 mục 13 |
| `created_at` | timestamptz | not null, mặc định `now()` |
| `due_at`, `repeat_rule`, `reminder_minutes` | timestamptz, jsonb, integer | null được |
| `content` / `attachments` | text / jsonb | not null, mặc định `''` / `'[]'` |

## 14. Test Cases — Ca kiểm thử

| Mã | Mục đích | Tiền điều kiện và dữ liệu | Các bước | Kết quả mong đợi | Ưu tiên |
|----|----------|---------------------------|----------|------------------|---------|
| TC-01 | Chặn khách | Chưa đăng nhập | Mở `/` | Chuyển `/login` | Cao |
| TC-02 | Thêm tối thiểu | Đã đăng nhập | Thêm note, tiêu đề "  Mua sữa  ", Lưu | Todo "Mua sữa" ở đầu; DB không có khoảng trắng hai đầu | Cao |
| TC-03 | Tiêu đề rỗng | Hộp thêm mở | Tiêu đề "   ", Lưu | "Vui lòng nhập tiêu đề công việc.", không có dòng mới | Cao |
| TC-04 | Biên 200/201 | Hộp thêm mở | Lưu 200 ký tự ASCII; rồi 201 ký tự | 200 lưu được; 201 báo "Tiêu đề không được dài quá 200 ký tự." và giữ tiêu đề | Cao |
| TC-05 | Thêm có ngày giờ | Hộp thêm mở | "Ngày mai 09:00", Lưu | Thẻ hiện "Hạn: {ngày mai} 09:00" | Cao |
| TC-06 | Thêm từ Lịch | Dạng Lịch | Chọn ngày D, "Thêm note" | Ô ngày giờ điền sẵn D 09:00 | Trung bình |
| TC-07 | Đánh dấu xong | Todo chưa xong | Tick checkbox | Nhãn "Hoàn thành", gạch ngang; số "Hoàn thành" trên dashboard +1; Tiến độ tăng | Cao |
| TC-08 | Sửa tại chỗ | Có Todo | "Sửa", nhập tiêu đề mới, "Lưu" | Tiêu đề mới; focus về nút "Sửa" | Cao |
| TC-09 | Xoá có xác nhận | Có Todo | "Xoá" → Huỷ; rồi "Xoá" → OK | Lần 1 không xoá; lần 2 Todo biến mất | Cao |
| TC-10 | Lưu chi tiết | Todo, chưa liên kết Google | Đổi tiêu đề, ngày giờ, nội dung, "Lưu chi tiết" | "Đã lưu thay đổi chi tiết task."; DB cập nhật đủ | Cao |
| TC-11 | Bỏ ngày giờ | Todo có `due_at` | Chi tiết → "Xoá ngày giờ" → Lưu | `due_at = null`, mất nhãn "Hạn" | Trung bình |
| TC-12 | Giữ nhắc nhở | Todo có `reminder_minutes = 30` | Chi tiết, chỉ đổi tiêu đề, Lưu | `reminder_minutes` vẫn 30 | Trung bình |
| TC-13 | Lặp hợp lệ | — | Gọi `addTodo` với `repeat_rule={"enabled":true,"frequency":"custom","intervalDays":2,"weekdays":[1,1,3]}` | DB lưu `weekdays` [1,3], `intervalDays` 2 | Trung bình |
| TC-14 | Lặp sai | — | Gọi `addTodo` với `intervalDays: 366`; rồi `frequency: "hourly"` | "Số ngày lặp lại phải là số nguyên từ 1 đến 365."; "Tần suất lặp lại không hợp lệ." | Trung bình |
| TC-15 | Làm sạch HTML | — | Gửi `content` có `<script>` và `<p onclick=…>` | Nội dung lưu không còn `script`, không còn `onclick` | Cao |
| TC-16 | Tải ảnh | Hộp thêm mở | Chọn 1 PNG 1 MB, Lưu | "Ảnh đính kèm (1)", ảnh thu nhỏ; thẻ hiện "1 ảnh" | Cao |
| TC-17 | Sai định dạng | Hộp thêm mở | Chọn tệp `.pdf` | Lỗi định dạng, không gọi upload | Cao |
| TC-18 | Vượt 20 MB | Đã gắn 19 MB | Chọn thêm tệp 2 MB | "Tổng dung lượng tệp đính kèm trong 1 note không được vượt quá 20 MB." | Cao |
| TC-19 | Payload tệp giả | Có Todo | Gọi `updateTodoDetails` với `attachments` có `url` ngoài `/api/note-attachments?` | "Thông tin ảnh đính kèm không hợp lệ." | Trung bình |
| TC-20 | Cách ly tệp | Tài khoản 1 có tệp P | Tài khoản 2 gọi `GET /api/note-attachments?path=P` | 403 | Cao |
| TC-21 | Cách ly Todo | Todo A của tài khoản 1 | Tài khoản 2 gọi `deleteTodo` với id A | "Không thể hoàn tất thao tác…"; A còn | Cao |
| TC-22 | Không quyền anon | Có publishable key | Gọi REST select `todos` không đăng nhập | Bị từ chối | Cao |
| TC-23 | Lọc và tìm | 3 Todo: xong, chưa xong, hẹn hôm nay | Chọn từng bộ lọc; tìm từ chỉ có trong nội dung | Số đếm đúng; tìm thấy theo nội dung | Trung bình |
| TC-24 | Tab áp dụng sidebar | Sidebar "Hôm nay"; có việc hôm nay và việc khác ngày | Chuyển Tab, chọn "Đang làm" | Chỉ hiện việc "Đang làm" có ngày hiển thị hôm nay (06 FR-10) | Thấp |

## 15. Giới hạn đã biết và Câu hỏi mở

### 15.1. Giới hạn đã biết

* `app/page.tsx` không select `repeat_rule`, nên giao diện không nhận quy tắc lặp đã lưu.
* `TodoRepeatPicker` (`app/todo-repeat-picker.tsx`) không được dùng ở đâu: UI không có chỗ đặt lặp; chỉ gọi Server Action trực tiếp mới lưu được.
* Lịch dùng `groupTodosByDate`, không dùng `groupTodosForCalendarDays`, nên Todo lặp chỉ hiện ở ngày gốc.
* `doesRepeatOccurOnDate` tính theo giờ địa phương nhưng không được UI gọi; sự kiện Google gửi `timeZone: "UTC"` kèm RRULE nên lặp được mở rộng theo UTC (giờ hẹn trước 07:00 Asia/Saigon có thể lệch thứ; chưa kiểm với Google thật, xem 03).
* App đếm tiêu đề theo đơn vị UTF-16, DB đếm theo ký tự: tiêu đề có emoji có thể bị app từ chối dù DB nhận.
* Gỡ tệp trong trình soạn xoá ngay trên Storage; đóng hộp không lưu thì Todo vẫn trỏ tới tệp đã xoá.
* Tệp đã tải rồi huỷ hộp, hoặc tệp của Todo đã xoá, vẫn nằm trên Storage; `size` trong `attachments` do client gửi, server không đối chiếu.
* Nội dung dài hơn 100 000 ký tự bị cắt im lặng.
* "Hôm nay" tính theo giờ trình duyệt; bản render phía server có thể dùng múi giờ server (chưa kiểm).
* Chưa kiểm với Supabase thật hay trình duyệt thật; test chỉ dùng mock (`tests/helpers/fake-supabase.ts`); chưa có test cho `lib/repeat.ts` và route `note-attachments`.
* Phiên bản 1 (trạng thái, ưu tiên, danh mục, lọc, sắp xếp, dashboard): giới hạn và quyết định xem 06 mục 15.

### 15.2. Ý trong bản nháp cũ chưa có trong code

* Bảng thống kê hình tròn: chưa có. Có dashboard dạng thẻ số (06 mục 5) và thanh "Tiến độ" ngang.
* Checklist theo nhóm công việc (tạo, sửa dạng xem bảng, nút tạo bảng): không có bảng hay cột nhóm.
* Phân loại màu từng task: màu theo trạng thái và ưu tiên (06 mục 5), không có cột màu riêng.
* Lưu lịch sử việc đã làm để thống kê: không có bảng lịch sử, chỉ có `is_done`.
* Dùng todo không cần đăng nhập: `/` luôn chuyển khách sang `/login`.
* Admin quản lý, vô hiệu hoá/mở khoá tài khoản: không có vai trò hay trang admin.
* Đăng nhập bằng Google: không có; OAuth Google chỉ để cấp quyền lịch.
* Tên tài khoản do người dùng đặt: không có bảng hồ sơ.
* Đồng hồ nhắc nhở trong app: không có; nhắc nhở chỉ gửi qua Google Calendar.

### 15.3. Câu hỏi mở

1. Có cần gắn `TodoRepeatPicker` vào form, select `repeat_rule` ở `/` và hiện Todo lặp trên Lịch không? — Người chốt: BA.
2. Giới hạn tiêu đề đếm theo ký tự hay đơn vị UTF-16? — Người chốt: BA.
3. Có cần dọn tệp mồ côi trên Storage khi huỷ hộp hoặc xoá Todo không? — Người chốt: BA.
4. Có giữ việc Tab bỏ qua bộ lọc sidebar còn Lịch thì áp dụng không? — Người chốt: BA.

## 16. Change Log — Lịch sử thay đổi

| Phiên bản | Ngày | Người cập nhật | Nội dung |
|-----------|------|----------------|----------|
| 1.0 | 27/11/2026, Asia/Saigon. | Claude. | Đặc tả SRS-TODO theo code nhánh `task/TASK-003` (gốc `f5c694e`): 24 FR, 14 BR, 9 AC, 24 TC. |
| 1.1 | 02/12/2026, Asia/Saigon. | Claude. | Theo code nhánh `task/TASK-004` (gốc `25a4c15`): sidebar còn "Tất cả note", "Hôm nay"; Tab và bộ lọc theo 06; checkbox đổi trạng thái qua `setTodoStatus`; nhãn "Hạn", "Bắt đầu", "Quá hạn"; migration thứ 8; cập nhật FR-02, FR-04, FR-07, FR-10, FR-13, FR-16, BR-13, AC-05, TC-05, TC-07, TC-11, TC-24, mục 11, 13, 15.2. Xem 06 cho phần chi tiết. |
| 1.2 | 02/12/2026, Asia/Saigon. | Claude. | Header bỏ "Đăng xuất", email, "Cài đặt" và nút thu gọn sidebar; đăng xuất nằm ở menu khối tài khoản trong sidebar (xem 01). Cập nhật mục 5 (dòng Sidebar, Header và thanh công cụ). FR-24: thêm menu tài khoản. |
