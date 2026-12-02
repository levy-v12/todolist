# Bàn giao doc-editor — TASK-004 — vòng 1

## Hạng mục
Hạng mục 2: README và SRS (AC6). Đường dẫn file tính từ `/home/vylt/Documents/ROOTFILE/TodoApp/`.

## Đã làm
| File | Thay đổi | Đối chiếu với code ở |
|---|---|---|
| `todo-app/README.md` | Thêm mục "Phiên bản 1: trạng thái, ưu tiên, danh mục, thời hạn, lọc, sắp xếp, dashboard" (dòng 24–43). Đổi "Ngày giờ hẹn" thành "Hạn" ở danh sách tính năng. Migration 8 vào danh sách (dòng 106), thêm đoạn mô tả file 8 và thứ tự chạy (dòng 130). Thêm `setTodoStatus`, `lib/todo-views.ts` vào "Cấu trúc chính". Đổi "Bảy" thành "Tám" file migration. | `app/actions.ts:292` (`setTodoStatus`), `app/todo-workspace.tsx:126–186, 553–617` (dashboard, filter, sort), `lib/todos.ts:58–150`, `lib/todo-views.ts:104–341`, `supabase/migrations/20260108000000_todos_status_priority_category_start.sql` |
| `docs/srs/06-cong-viec-v1.md` | Viết lại theo code thật và D1–D2. Header: Status (chưa commit, chỉ mock), Version 1.0, Date 02/12/2026. Mục 0, 4, 5, 6 (FR), 8, 9 (BR), 10 (AC-01, AC-12, AC-15), 11, 13 (API, cột mới, thứ tự kiểm), 14 (bảng test file), 15 (15.1 giới hạn; 15.2 thành bảng "Quyết định đã chốt" 10 dòng, ngày 02/12/2026), 16 (Change Log 1.0). | Mỗi FR/BR/AC đối chiếu ở các file trên; `app/page.tsx:37–71`, `app/todo-tabs.tsx:13–19`, `app/todo-item.tsx:100–275`, `app/todo-detail-modal.tsx:134–147, 196–250, 438–448`, `app/todo-form.tsx` (nhãn), `app/todo-field-selects.tsx` (nhãn, "Không chọn") |
| `docs/srs/02-todo.md` | Header: Date 02/12/2026, Status (nhánh `task/TASK-004`, chỉ mock), Version 1.0 → 1.1. Nguồn đối chiếu đổi sang `task/TASK-004`, gốc `25a4c15`. §4 (8 migration). §5: sidebar, Thẻ, Tab, Hộp thêm, Chi tiết. FR-02, FR-04, FR-07, FR-10, FR-13, FR-16. §8 (bước 1, 4). BR-13 (migration 3–8, 4 cột mới). AC-05. §11 (lọc rỗng, lỗi trạng thái). §13 (addTodo, setTodoStatus, setTodoDone, updateTodoDetails, bảng `public.todos`). TC-05, TC-07, TC-11, TC-24. §15.1 (dòng trỏ sang 06), §15.2 (2 dòng). §16 thêm dòng 1.1. | `app/todo-workspace.tsx:102–113, 176–186` (sidebar, filter), `app/todo-item.tsx:189–248` (checkbox, nhãn Bắt đầu/Hạn/Quá hạn), `app/todo-tabs.tsx:13–19`, `app/actions.ts:263–315, 370–541`, `supabase/migrations/...` |
| `docs/srs/README.md` | Dòng 06: bỏ "(đặc tả đích, chưa code)". | `docs/srs/06-cong-viec-v1.md` (nay có code) |

Không sửa code, không sửa `.env*`, `.gitignore`, `rules/`, `.claude/`, `PROJECT.md`, `tasks/*/request.md`. Không commit.

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở |
|---|---|
| AC6: `todo-app/README.md` mô tả trường mới, lọc, sắp xếp, dashboard, migration mới | `todo-app/README.md:24–43` (trường mới, lọc, sắp xếp, dashboard), `todo-app/README.md:97–130` (migration 8, thứ tự chạy) |
| AC6: `docs/srs/06-cong-viec-v1.md` cập nhật theo code thật và D1–D2; bỏ câu hỏi đã chốt, Status, Change Log | Header (Status, Version 1.0, Date 02/12/2026); mục 6 FR-01, FR-03, FR-06, FR-08, FR-11, FR-16; mục 9 BR-02, BR-03, BR-06, BR-09, BR-10; mục 10 AC-01, AC-12, AC-15; mục 15.2 (bảng 10 dòng); mục 16 (dòng 1.0) |
| AC6: `docs/srs/02-todo.md` sửa FR-07, bộ lọc sidebar, Tab, checkbox; thêm Change Log | FR-07 (dòng "Tab áp dụng bộ lọc sidebar..."), FR-04 (sidebar), §5 (Sidebar, Tab), FR-13 (`setTodoStatus`), §16 (dòng 1.1) |
| AC6: `docs/srs/README.md` cập nhật mô tả dòng 06 | `docs/srs/README.md` dòng 06 |
| Liên quan AC1 (đối chiếu FR/BR với code) | Xem mục "Đã làm" cột "Đối chiếu với code ở" |

## Xử lý danh sách cần sửa (từ vòng 2)
Không áp dụng (vòng 1).

## Tự kiểm
- Mỗi tiêu chí nghiệm thu về tài liệu đã đáp ứng ở đâu (`file:dòng`)? Đạt. Xem bảng "Đối chiếu tiêu chí nghiệm thu".
- Mỗi câu mô tả hành vi đã đối chiếu với code ở đâu? Đạt. Cột "Đối chiếu với code ở" ở mục "Đã làm". Tên hàm, nhãn, thông báo đã so với chuỗi trong code: `Trạng thái không hợp lệ.`, `Mức ưu tiên không hợp lệ.`, `Ngày bắt đầu phải trước hoặc bằng hạn.`, `Không có công việc phù hợp.`, `Thử thay đổi bộ lọc hoặc xoá từ khoá tìm kiếm.`, `Đánh dấu hoàn thành` / `Đánh dấu chưa hoàn thành`, `Không có ghi chú nào trong tab này.`. Riêng "Ngày giờ hẹn không hợp lệ." (thông báo lỗi) vẫn còn trong code (`app/todo-detail-modal.tsx:81`), SRS giữ nguyên.
- Ví dụ lệnh, tên hàm, đường dẫn đều có thật? Đạt. Không có lệnh mới trong README. Hàm: `setTodoStatus`, `setTodoDone`, `addTodo(prevState, formData)`, `updateTodoDetails`, `filterByStatusAndPriority`, `filterByTab`, `sortTodos`, `applyTodoView`, `getDashboardStats`, `getTodoStatus`, `isOverdue`, `validateDateRange`, `validateStartAt`, `validateStatus`, `validatePriority`, `validateCategory`. Tên file test trong 06 mục 14 đã kiểm bằng Glob: 5 file tồn tại.
- Liên kết nội bộ đều trỏ đúng? Đạt. `docs/srs/06-cong-viec-v1.md` (từ 02, 06), `01-tai-khoan.md`, `02-todo.md`, `03-google-calendar.md` đều tồn tại (Glob). README của repo không còn link ra ngoài repo.
- Đã tìm hết các chỗ khác nhắc tới cùng thông tin? Đạt phần chính: `docs/srs/README.md` (dòng 06), `todo-app/README.md` (danh sách tính năng, migration, cấu trúc). Không tìm thấy nơi nào khác trong `docs/srs/` nhắc "Ngày giờ hẹn" hay sidebar "Đang làm" ngoài 02 và 06 (đã sửa), trừ 04/05 bên dưới.
- `git status` chỉ có file trong phạm vi? Chưa kiểm được: không có Bash trong phiên này, không chạy được `git status`. Chỉ đã sửa 4 file trong phạm vi (`todo-app/README.md`, `docs/srs/06-cong-viec-v1.md`, `docs/srs/02-todo.md`, `docs/srs/README.md`) và file bàn giao này. Agent tổng cần chạy `git status` để xác nhận.
- Vòng 2 trở đi: không áp dụng.

## Bị chặn / Chưa làm được
- Không chạy được `git status` (không có Bash). Xem mục Tự kiểm.
- Không chạy được `npm test`/`lint`/`build`: không liên quan tới tài liệu, không cần để đóng hạng mục này.
- Không kiểm trên Supabase thật, trình duyệt thật (đúng giới hạn của task). Các chỗ này đã ghi trong 06 mục 15.1 và 02 Status.

## Câu hỏi
1. Phiên bản SRS 02 tôi nâng từ 1.0 lên 1.1 (yêu cầu không nói rõ). Nếu không muốn đổi số phiên bản thì cho tôi biết, tôi đổi lại.
2. Mục 15 của SRS 06 đổi tên thành "Giới hạn đã biết và Quyết định đã chốt" vì không còn câu hỏi mở. Cần xác nhận.
3. Yêu cầu D1–D3 không nói vị trí hàng lọc. Code đặt hàng lọc thành hàng riêng ngay dưới thanh tìm kiếm (không cùng hàng). SRS 06 mục 5 ghi theo code và nêu lệch so với mục 5 cũ ("sau ô tìm kiếm") ở mục 15.1. Cần xác nhận cách ghi này.

## Phát hiện thêm ngoài phạm vi
- `docs/srs/04.overviewboard.md` và `docs/srs/05.refactorUI.md` có trong thư mục nhưng không có trong bảng `docs/srs/README.md`. Không sửa vì ngoài phạm vi.
- Từ bàn giao của coder (chưa tự kiểm lại): test "Tab 'Hôm nay' đếm 1" trong `tests/todo-workspace-v1.test.tsx` dùng giờ hiện tại, có thể lệch quanh nửa đêm. Đây là việc của tester/coder.
- Từ bàn giao của coder: `updateTodoDetails` luôn ghi `due_at`; nếu client không gửi `start_at` mà hạn mới sớm hơn `start_at` đã lưu thì DB chặn và người dùng thấy lỗi chung "Không thể cập nhật chi tiết công việc.". UI hiện luôn gửi `start_at` nên ít gặp. SRS chưa ghi chỗ này; tôi không kiểm lại code.
- Dashboard tính "Quá hạn" trong `useMemo` theo `initialTodos`. Đã ghi vào 06 mục 15.1.
