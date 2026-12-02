# Bàn giao coder — TASK-004 — vòng 1

## Hạng mục
Hạng mục 1: Migration, Server Action, lọc/sắp xếp/dashboard, giao diện, test.

## Đã làm
Đường dẫn tính từ `todo-app/`.

| File | Thay đổi | Lý do |
|---|---|---|
| `supabase/migrations/20260108000000_todos_status_priority_category_start.sql` (mới) | Thêm `status` (not null, default `todo`), `priority`, `category` (nullable, không default), `start_at`; `check` cho từng cột và `start_at <= due_at`; chuyển `is_done=true` thành `completed`; `grant update` theo cột cho 4 cột mới. Không đụng policy/RLS. Chạy lại an toàn. | AC3, BR-01..06, BR-11, D1 |
| `lib/todos.ts` | Hằng số, nhãn, kiểu; `validateStatus/Priority/Category/StartAt/DateRange`. Rỗng = `null` (không gửi). | FR-02, BR-01..05, D1 |
| `lib/todo-views.ts` | `TodoRecord` thêm 4 cột (tuỳ chọn); `getTodoStatus` (suy từ `is_done` nếu thiếu cột), `isOverdue`, `filterByStatusAndPriority`, `sortTodos`, `applyTodoView`, `filterByTab`, `getTabCounts`, `getDashboardStats`. `NoteTabKey` đổi thành `all/todo/in_progress/completed/today`. `filterTodos` và `getTodoCounts` giữ hành vi cũ. | FR-07..FR-17, BR-09, BR-10, D1, D2 |
| `app/actions.ts` | `addTodo` và `updateTodoDetails` nhận `status/priority/category/start_at` theo thứ tự kiểm của SRS mục 13; thêm `setTodoStatus` (ghi `status` và `is_done`); `setTodoDone` ghi thêm `status`. | FR-01..05, BR-07, AC-16, AC-17 |
| `app/page.tsx` | Select thêm 4 cột ở mức đầy đủ; 2 mức thử lại giữ nguyên (thiếu cột thì suy ra từ `is_done`). | FR-06 |
| `app/todo-field-selects.tsx` (mới) | 3 ô chọn Trạng thái / Ưu tiên / Danh mục dùng chung (ưu tiên, danh mục có "Không chọn"). | FR-02, D1 |
| `app/todo-form.tsx` | Thêm 3 ô chọn, "Ngày bắt đầu (tuỳ chọn)"; "Ngày giờ hẹn (tuỳ chọn)" đổi thành "Hạn (tuỳ chọn)". | SRS mục 5 |
| `app/todo-detail-modal.tsx` | Thêm 3 ô chọn và ô bắt đầu, gửi đủ khi lưu; nhãn "Hạn", "Bắt đầu"; nút "Đánh dấu hoàn thành/chưa hoàn thành" gọi `setTodoStatus`; nhãn trạng thái 3 giá trị. | FR-02, FR-04 |
| `app/todo-item.tsx` | Checkbox gọi `setTodoStatus` (tick = `completed`, bỏ tick = `todo`); nhãn trạng thái, ưu tiên (có màu + chữ), danh mục (chỉ hiện khi có), "Bắt đầu:", "Hạn:", "Quá hạn". | FR-04, BR-10, D1, D2 |
| `app/todo-tabs.tsx` | 5 tab "Tất cả / Cần làm / Đang làm / Hoàn thành / Hôm nay"; nhận danh sách đã qua FR-09 (bỏ prop `searchQuery`). | FR-10 |
| `app/todo-workspace.tsx` | Dashboard 5 thẻ + "Hoàn thành {x}%"; sidebar chỉ còn "Tất cả note", "Hôm nay"; hàng lọc Trạng thái / Ưu tiên / Sắp xếp (5 lựa chọn) dưới ô tìm kiếm; "Xoá bộ lọc"; thông báo rỗng "Không có công việc phù hợp."; Tiến độ dùng số liệu dashboard. | FR-09..FR-19 |
| `tests/todo-fields.test.ts` (mới) | TC-01, TC-02. | AC4 |
| `tests/todo-views-v1.test.ts` (mới) | TC-07..TC-10, D1 (lọc, sắp), D2 (đếm Quá hạn), tab. | AC4 |
| `tests/todo-v1-actions.test.ts` (mới) | TC-03..TC-06, AC-02, AC-03, AC-16, AC-17, `setTodoDone`. | AC4 |
| `tests/todo-workspace-v1.test.tsx` (mới) | TC-11..TC-14, dashboard, sidebar, lọc/sắp. | AC4 |
| `tests/migration-v1.test.ts` (mới) | TC-15 (kiểm nội dung file SQL, không có Postgres thật). | AC4 |
| `tests/todo-workspace.test.tsx`, `tests/todo-mutations.test.ts` | Sửa 6 assert cũ, xem mục "Câu hỏi". | Spec đổi hành vi |

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở | Test kiểm chứng |
|---|---|---|
| AC1 (FR-01..19, BR-01..12) | FR-01/02/03/05: `app/actions.ts:46`, `:370`; FR-04: `:292`; FR-06: `app/page.tsx:40`; FR-07..13: `lib/todo-views.ts:171-283`; FR-14: Lịch dùng danh sách đã sắp từ `todo-workspace.tsx`; FR-15: state ở workspace; FR-16/17: `lib/todo-views.ts:317`; FR-18/19: `todo-workspace.tsx` (stats tính lại từ `initialTodos`); BR-01..05: `lib/todos.ts:102-150`; BR-06/11: migration; BR-07: `actions.ts` (cả 3 action ghi cặp `status` + `is_done`); BR-09/10: `todo-views.ts:104-115,213`; BR-12: không đổi code Google | `todo-fields`, `todo-views-v1`, `todo-v1-actions`, `todo-workspace-v1`, `migration-v1` |
| AC2 (AC-01..17) | AC-01/02: `todo-form.tsx`, `todo-item.tsx`; AC-03/17: `actions.ts`; AC-04/05: `todo-item.tsx`; AC-06..11: `todo-workspace.tsx` + `todo-views.ts`; AC-12/13: dashboard `todo-workspace.tsx:626`; AC-14: `todo-item.tsx:253`; AC-15: migration; AC-16: `setTodoStatus` qua `mutateTodo` | AC-01: workspace-v1 "D1 / AC-01"; AC-02: workspace-v1 + actions-v1; AC-03: actions-v1; AC-04/05: workspace-v1 "checkbox"; AC-06..11: workspace-v1 "lọc và sắp xếp"; AC-12: views-v1 + workspace-v1 "dashboard"; AC-13: workspace-v1 "danh sách rỗng"; AC-14: workspace-v1 "nhãn Quá hạn"; AC-15: migration-v1; AC-16: actions-v1 "id của người khác"; AC-17: actions-v1 "giá trị sai" |
| AC3 | Migration 20260108000000: cột + 4 `check`, backfill, `grant update (status, priority, category, start_at)`, không có `policy` | `tests/migration-v1.test.ts` (kiểm nội dung văn bản; chưa chạy trên Postgres thật) |
| AC4 | TC-01/02: `todo-fields`; TC-03/04/05/06: `todo-v1-actions`; TC-07..10: `todo-views-v1`; TC-11..14: `todo-workspace-v1`; TC-15: `migration-v1`; D1 và D2 có test riêng | 5 file test mới; test cũ vẫn chạy (6 assert phải đổi, xem "Câu hỏi") |
| AC5 | Lệnh bên dưới | Log chạy ở mục "Lệnh đã chạy" |

## Xử lý danh sách cần sửa (từ vòng 2)
Không áp dụng (vòng 1).

## Tự kiểm
- AC thuộc hạng mục đã đáp ứng ở đâu: đạt, xem bảng trên.
- `git status` chỉ có file trong phạm vi: đạt. File đổi đều nằm trong `todo-app/`, không đụng `README.md`, `.env*`. `.gitignore` hiện ở trạng thái `M` nhưng là thay đổi có sẵn của người dùng (plan.md đã ghi), tôi không sửa. `.env.local`, `.next/`, `node_modules/`, `next-env.d.ts`, `tsconfig.tsbuildinfo` là file chưa theo dõi có sẵn/do build sinh ra.
- Hành vi mới có test kiểm chứng: đạt. 5 file test mới, tổng 470 test pass.
- Test/lint/build đã chạy: đạt, xem bảng dưới.
- Code tạm, log debug, TODO: không có.
- Vòng 2: không áp dụng.

## Lệnh đã chạy
Trong `todo-app/`:

| Lệnh | Kết quả |
|---|---|
| `npm test` | Pass: 27 file, 470 test (trước đó 22 file, 327 test) |
| `npm run lint` | Pass, không cảnh báo |
| `npx tsc --noEmit` | Pass, không lỗi |
| `npm run build` | Pass (Compiled successfully, 12 trang) |

## Bị chặn / Chưa làm được
- Migration chưa chạy trên Postgres thật (R12). TC-15 chỉ kiểm nội dung file SQL bằng văn bản, không chạy được `check` hay backfill.
- Chưa kiểm trên trình duyệt thật. UI kiểm bằng jsdom + mock.
- README và SRS thuộc hạng mục 2 (doc-editor), tôi không sửa.

## Câu hỏi
Đây là các chỗ "test cũ vẫn pass" (AC4) xung đột với yêu cầu đã chốt. Tôi chọn theo SRS 06 và sửa assert tương ứng. Nhờ agent tổng/reviewer xác nhận. Không xoá test nào, không nới assert.

| Test cũ | Sửa | Lý do |
|---|---|---|
| `tests/todo-workspace.test.tsx` "chuyển đổi qua lại giữa 4 chế độ" | tab `/Đã xong/` đổi thành `/Hoàn thành/` | Tab đổi nhãn theo SRS mục 5 |
| cùng file, "lọc note theo thanh tìm kiếm…" | bước bấm nút sidebar "Đang làm" đổi thành chọn ô "Trạng thái" = Cần làm; assert kết quả giữ nguyên | Sidebar bỏ "Đang làm" (D3 câu 3) |
| cùng file, "bấm nút Thêm note mở popup…" | `getByLabelText("Ngày giờ hẹn (tuỳ chọn)")` đổi thành `"Hạn (tuỳ chọn)"` | Đổi nhãn theo SRS mục 5 |
| cùng file, "mở chi tiết task…" | `getByText("Ngày giờ hẹn")` đổi thành `"Hạn"`; `getByLabelText("Đặt / đổi ngày giờ hẹn")` đổi thành `"Hạn (tuỳ chọn)"` | Như trên |
| cùng file, mock `@/app/actions` | thêm `setTodoStatus` vào mock | Component nay import action này |
| `tests/todo-mutations.test.ts` `setTodoDone` | assert `update` từ `{ is_done }` thành `{ is_done, status }` (chặt hơn) | BR-07/FR-05, D3 câu 9: `setTodoDone` đồng bộ `status`. Nếu muốn giữ nguyên assert cũ thì phải bỏ BR-07 cho `setTodoDone` hoặc dùng trigger DB. |

Nếu muốn giữ nhãn cũ "Ngày giờ hẹn" ở hai hộp thì cho tôi biết, sửa lại được ngay (SRS 06 mục 5 viết đổi thành "Hạn").

Các quyết định tôi tự chọn khi SRS chưa nói rõ:
- `updateTodoDetails`: `status` gửi rỗng thì giữ nguyên (cột không nhận null); `priority`/`category`/`start_at` gửi rỗng thì đặt `null`.
- `addTodo`: trường không chọn thì không đưa vào `insert` (DB dùng mặc định/`null`), nên test cũ `insert({ title })` vẫn đúng.
- Khi lọc ra rỗng ở Grid/List, chỉ hiện một nút "Xoá bộ lọc" (trong vùng thông báo); thanh công cụ ẩn nút của nó lúc đó. "Xoá bộ lọc" đặt lại cả sidebar, tìm kiếm, trạng thái, ưu tiên; giữ sắp xếp.
- Nhãn nút trong chi tiết đổi thành "Đánh dấu hoàn thành" / "Đánh dấu chưa hoàn thành". Checkbox giữ `aria-label` cũ "Đã xong: {tiêu đề}".

## Phát hiện thêm ngoài phạm vi
- `updateTodoDetails` luôn ghi `due_at`; nếu client không gửi `start_at` mà hạn mới sớm hơn `start_at` đang lưu thì chỉ DB `check` chặn, người dùng thấy lỗi chung "Không thể cập nhật chi tiết công việc." (UI hiện luôn gửi `start_at` nên bị chặn sớm hơn bằng câu đúng).
- Lịch (`app/todo-calendar.tsx`) vẫn dùng `item.is_done` để tô màu; đúng vì `is_done` luôn bằng `status = completed`, nhưng dòng cũ lệch dữ liệu sẽ tô sai.
- Test "Tab 'Hôm nay' đếm 1" trong `todo-workspace-v1.test.tsx` dùng giờ hiện tại, có thể lệch trong vài giây quanh nửa đêm.
