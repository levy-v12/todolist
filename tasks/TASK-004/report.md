# Báo cáo: TASK-004 — Phiên bản 1: trạng thái, ưu tiên, danh mục, thời hạn, lọc, sắp xếp, dashboard

**Kết quả: ĐẠT** · Điểm: 96/100 · Số vòng: 2/3 · Nhánh: `task/TASK-004` (gốc `25a4c15`, commit `9a3a43c`)

## Tóm tắt

Thêm `status` (3 trạng thái), `priority`, `category` (để trống được), `start_at`; ô chọn trong hộp thêm/chi tiết; nhãn trên thẻ; lọc trạng thái + ưu tiên; 5 kiểu sắp xếp; dashboard 5 thẻ có "Quá hạn"; migration mới. Đăng nhập, CRUD, tìm kiếm, Google Calendar giữ nguyên. README, SRS 06, SRS 02 cập nhật theo code.

## Tiêu chí nghiệm thu

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC1 FR/BR của SRS 06 + D1–D3 | Đạt | `app/actions.ts`, `lib/todos.ts`, `lib/todo-views.ts`; `work/review-r1.md` |
| AC2 AC-01..17 của SRS 06 | Đạt | `tests/todo-workspace-v1.test.tsx`, `tests/todo-v1-actions.test.ts`, `tests/migration-v1.test.ts` |
| AC3 Migration | Đạt | `supabase/migrations/20260108000000_todos_status_priority_category_start.sql` |
| AC4 Test | Đạt | 5 file test mới; đánh giá R6 trong `work/review-r1.md` |
| AC5 build/test/lint | Đạt | `work/logs/r2-build.log`, `r2-test.log`, `r2-lint.log` |
| AC6 Tài liệu | Đạt | `todo-app/README.md`, `docs/srs/06-cong-viec-v1.md`, `docs/srs/02-todo.md`, `docs/srs/README.md` |

## Thay đổi

| File | Loại | Nội dung |
|---|---|---|
| `todo-app/app/actions.ts` | code | `setTodoStatus` mới; `addTodo`/`updateTodoDetails` nhận 4 trường mới; `setTodoDone` ghi cả `status` |
| `todo-app/lib/todos.ts`, `lib/todo-views.ts` | code | Kiểm hợp lệ, lọc, sắp xếp, đếm dashboard, quá hạn |
| `todo-app/app/todo-*.tsx`, `app/page.tsx`, `app/todo-field-selects.tsx` (mới) | code | Ô chọn, nhãn, hàng lọc/sắp xếp, dashboard, Tab 3 trạng thái |
| `todo-app/supabase/migrations/20260108000000_…sql` (mới) | code | 4 cột, `check`, chuyển dữ liệu cũ, grant |
| `todo-app/tests/*` (5 mới, 2 sửa) | test | TC-01..15, D1, D2; 2 file cũ đổi nhãn theo SRS |
| `todo-app/README.md`, `docs/srs/02,06,README` | tài liệu | Theo code |

Commit `9a3a43c`: 19 file trong `todo-app/` (12 sửa, 7 mới). Vòng 2: `updateTodoDetails` kiểm `start_at ≤ due_at` với `start_at` đã lưu; neo giờ test "Hôm nay"; +3 test.

## Kết quả kiểm tra

| Lệnh | Kết quả | Log |
|---|---|---|
| build | pass | `work/logs/r2-build.log` |
| test | 473/473 (27 file) | `work/logs/r2-test.log` |
| lint | pass | `work/logs/r2-lint.log` |

## Điểm chấm

| Tiêu chí | Điểm | Ghi chú |
|---|---|---|
| C1 Đúng yêu cầu | 30/30 | |
| C2 Đúng phạm vi | 15/15 | |
| C3 Chất lượng code | 18/20 | "Quá hạn" tính lúc render; lặp khối kiểm |
| C4 Test | 19/20 | Migration chỉ kiểm văn bản |
| C5 Tài liệu | 10/10 | |
| C6 Bàn giao | 4/5 | |

## Diễn biến các vòng

| Vòng | Cổng máy | Điểm | Lý do chưa đạt |
|---|---|---|---|
| 1 | PASS | 93 | — (đạt; người dùng yêu cầu sửa 2 mục nên sửa) |
| 2 | PASS | 96 | — |

Tester ghi FAIL vòng 1 vì `.gitignore` và việc đổi assert test cũ; agent tổng không coi là lỗi cổng máy (cả 3 lệnh exit 0), lý do ở `work/state.md`; reviewer đánh giá độc lập R6 và chấp nhận.

## Còn tồn và câu hỏi cần bạn quyết

- Chưa chạy migration trên Postgres thật, chưa thử trên trình duyệt thật.
- Nợ nhỏ reviewer ghi, không bắt sửa: "Quá hạn" tính lúc render (có thể lệch khi hydrate); `updateTodoDetails` lặp ba khối kiểm; mock `tests/helpers/fake-supabase.ts` bỏ qua lọc `user_id`.
- Commit theo quyết định người dùng sau vòng 1 (`work/plan.md`); `request.md` vẫn ghi "Cho phép commit: không". Chưa push, chưa merge vào `main`.
- SRS (`docs/srs/`) và hồ sơ task nằm ở repo cha, chưa commit.

## Phát hiện thêm ngoài phạm vi

- `docs/srs/04.overviewboard.md`, `05.refactorUI.md` rỗng, không có trong `docs/srs/README.md`.
