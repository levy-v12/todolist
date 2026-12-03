# Bản chấm — TASK-004 — vòng 1

VERDICT: PASS
SCORE: 93/100
BLOCKERS: không có

## Điểm
| Tiêu chí | Điểm | Tối đa | Lý do trừ (kèm dẫn chứng) |
|---|---|---|---|
| C1 Đúng yêu cầu | 29 | 30 | -1: `updateTodoDetails` luôn ghi `due_at`. Khi client không gửi `start_at` mà hạn mới sớm hơn `start_at` đã lưu, `validateDateRange` không chạy (`app/actions.ts` khoảng dòng 388-395, nhánh `if (startValidation && startValidation.ok)`). Chỉ `check` của DB chặn, người dùng thấy lỗi chung. Coder đã tự ghi nhận. UI luôn gửi `start_at` nên rủi ro thấp. |
| C2 Đúng phạm vi | 15 | 15 | Diff code nằm trong `todo-app/`. Không đụng `.env*`. `.gitignore` là thay đổi có trước task (plan.md), không tính. Không thêm thư viện, không import Supabase vào file `"use client"` (grep `app/todo-*.tsx` không thấy). Migration cũ giữ nguyên, chỉ thêm file mới. |
| C3 Chất lượng code | 18 | 20 | -1: `app/todo-item.tsx` và `app/todo-workspace.tsx` tính "Quá hạn" bằng `new Date()` ngay lúc render. Có thể lệch giữa server và client khi hydrate nếu `due_at` rơi vào khoảng giữa hai thời điểm đó. Rủi ro nhỏ. -1: `updateTodoDetails` lặp lại ba khối `has → validate → fail` gần giống nhau (`app/actions.ts` khoảng dòng 400-420). Chấp nhận được, chỉ là nợ nhỏ. |
| C4 Test | 18 | 20 | -1: test "Tab 'Hôm nay' đếm 1" trong `tests/todo-workspace-v1.test.tsx` dùng giờ hệ thống, có thể lệch quanh nửa đêm (coder đã ghi). -1: AC-15 và TC-15 chỉ kiểm nội dung văn bản file SQL (`tests/migration-v1.test.ts`), không có kiểm chứng chạy được. Giới hạn đã được ghi rõ, nên chỉ trừ nhẹ. |
| C5 Tài liệu | 9 | 10 | -1: `docs/srs/` chưa được track nên không có diff để so. Đã đọc trực tiếp 06, các chỗ chính của 02 và dòng 06 của `docs/srs/README.md`, đều khớp code. Nhưng `docs/srs/02-todo.md:143` ghi thông điệp "Trạng thái công việc không hợp lệ." cho `setTodoDone`. Chưa đối chiếu chuỗi này với code. Nên kiểm lại. |
| C6 Bàn giao | 4 | 5 | -1: bàn giao doc-editor không chạy được `git status` (không có Bash) nên mục "phạm vi" chưa tự kiểm. Mọi mục khác đủ, có `file:dòng`, có nêu việc tồn. |

## Tiêu chí nghiệm thu
| AC | Kết quả | Ở đâu trong diff | Kiểm chứng |
|---|---|---|---|
| AC1 (FR-01..19, BR-01..12) | Đạt | `app/actions.ts`: `addTodo`, `setTodoStatus`, `updateTodoDetails`, `setTodoDone`. `lib/todos.ts`: validate. `lib/todo-views.ts`: lọc, sắp, tab, dashboard, `isOverdue`. `app/todo-workspace.tsx`, `todo-item.tsx`, `todo-tabs.tsx`, `todo-form.tsx`, `todo-field-selects.tsx`. Migration mới. BR-12: không đổi code Google. | `r1-test.log`: 470/470 pass. Đã đọc code và đối chiếu từng FR/BR với SRS 06, không thấy lệch. |
| AC2 (AC-01..17) | Đạt | AC-01: `todo-form.tsx` + `todo-item.tsx` (ưu tiên/danh mục chỉ hiện khi có). AC-12: `getDashboardStats` + 5 thẻ. AC-15: migration. | `tests/todo-workspace-v1.test.tsx:178` (D1/AC-01), `:273` (dashboard, AC-12/13), `:336`, `:355`. AC-17 và AC-16 trong `tests/todo-v1-actions.test.ts`. AC-15 trong `tests/migration-v1.test.ts` (kiểm văn bản). Tester ghi chưa thấy AC-15/17 trong test, nhưng đã thấy ở các file trên. |
| AC3 (migration) | Đạt | `supabase/migrations/20260108000000_todos_status_priority_category_start.sql`: 4 cột, `check` cho status/priority/category và `start_at <= due_at`. Backfill `is_done=true` → `completed`. `priority`, `category` null, không default (D1). `grant update (status, priority, category, start_at)`. Không có `policy` nào. | `tests/migration-v1.test.ts`. Không chạy Postgres thật, đúng R12. |
| AC4 (test TC-01..15, D1, D2; test cũ không nới) | Đạt | 5 file test mới. D1 ở `todo-views-v1.test.ts:75, :156`. D2 ở `:249`. | Xem mục R6 bên dưới. |
| AC5 (build/test/lint) | Đạt | — | `logs/r1-*.log`: build, test, lint đều exit 0. |
| AC6 (tài liệu) | Đạt | `todo-app/README.md` có mục "Phiên bản 1", migration thứ 8 và các sửa liên quan. SRS 06 có header, 15.2 dạng bảng quyết định đã chốt và Change Log 1.0. SRS 02 sửa FR-04, FR-07, Tab, checkbox và có dòng Change Log 1.1. `docs/srs/README.md` dòng 06 đã bỏ "chưa code". | Đọc trực tiếp. Khớp code. |

## Đánh giá R6 (sửa assert test cũ), độc lập
Không phải né test. Không xoá test, không `skip`/`only`. Cả 6 chỗ sửa là hệ quả bắt buộc của hành vi mới theo yêu cầu và SRS 06:
- `tests/todo-mutations.test.ts`: assert `update` đổi từ `{ is_done }` thành `{ is_done, status }`. Assert chặt hơn chứ không nới. Phù hợp BR-07 và D3 câu 9 (`setTodoDone` ghi đồng bộ `status`).
- `tests/todo-workspace.test.tsx`: tab "Đã xong" → "Hoàn thành", nhãn "Ngày giờ hẹn" → "Hạn". Cả hai do SRS 06 mục 5 đổi tên. Thêm `setTodoStatus` vào mock do component nay import action này.
- Bước bấm sidebar "Đang làm" → chọn ô lọc "Trạng thái = Cần làm". Sidebar bỏ "Đang làm" theo D3 câu 3. Kết quả mong đợi (assert dữ liệu hiện/ẩn) giữ nguyên.
Chấp nhận. Điểm AC4 "không nới assert" được hiểu là không làm yếu kiểm chứng, và các sửa này không làm yếu.

## Lỗi chặn
| Mã | Mô tả | Dẫn chứng |
|---|---|---|
| (không có) | `.gitignore` bị comment: thay đổi của người dùng có trước task (plan.md), ngoài phạm vi chấm. Tester ghi FAIL vì lý do này, nhưng không do agent gây ra. | `tasks/TASK-004/work/plan.md` ghi chú 2026-12-02 |

## Danh sách cần sửa
| # | Agent | File:dòng | Vấn đề | Yêu cầu sửa | Mức |
|---|---|---|---|---|---|
| 1 | coder | `app/actions.ts` khoảng 388-395 | `updateTodoDetails` không kiểm `start_at ≤ due_at` khi không gửi `start_at` | Khi không gửi `start_at` thì đọc `start_at` hiện có của dòng để kiểm, hoặc ghi vào bàn giao là giới hạn đã biết | nên sửa |
| 2 | coder | `tests/todo-workspace-v1.test.tsx` (test "Tab 'Hôm nay' đếm 1") | Dùng giờ hệ thống, có thể lệch quanh nửa đêm | Dùng fake timer hoặc ngày cố định | nên sửa |
| 3 | doc-editor | `docs/srs/02-todo.md:143` | Chưa đối chiếu chuỗi "Trạng thái công việc không hợp lệ." của `setTodoDone` với code | Đối chiếu với `app/actions.ts` và sửa nếu lệch | nên sửa |

## Cần làm rõ
- Test cũ `tests/todo-workspace.test.tsx` đổi selector và nhãn thay vì giữ nguyên. Tôi coi là hợp lệ vì spec mới đổi nhãn. Nếu chủ dự án hiểu AC4 là "không sửa một dòng nào của test cũ" thì cần quyết lại ở cấp yêu cầu.
- `docs/srs/` chưa được track nên không có diff. Tôi chỉ đọc nội dung hiện tại.

VERDICT: PASS
