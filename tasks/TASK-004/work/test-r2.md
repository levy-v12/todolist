# Cổng máy — TASK-004 — vòng 2

VERDICT: PASS

Build, test, lint đều mã thoát 0. Không có lệnh chạy lại (không có lệnh fail, không chập chờn).

## Lệnh đã chạy
| Bước | Lệnh | Mã thoát | Tóm tắt | Log |
|---|---|---|---|---|
| Cài đặt | không chạy | — | Yêu cầu nói node_modules đã có | — |
| Build | `npm run build` | 0 | Build xong. Có 1 cảnh báo: Next.js bỏ qua `package-lock.json` vì nằm ngoài repo git (môi trường) | `tasks/TASK-004/work/logs/r2-build.log` |
| Test | `npm test` | 0 | 27 file, 473 test, tất cả pass (r1: 470) | `tasks/TASK-004/work/logs/r2-test.log` |
| Lint | `npm run lint` | 0 | Không có lỗi | `tasks/TASK-004/work/logs/r2-lint.log` |
| Tài liệu | không có | — | `PROJECT.md` ghi "không có" | — |
| Git | `git -C todo-app status --short` | 0 | 12 file M, 7 mục ?? (trong đó có migration mới, `app/todo-field-selects.tsx`, 5 file test mới) | `tasks/TASK-004/work/logs/r2-gitstatus.log` |

## Lỗi
Không có lỗi cổng máy.

## Dấu hiệu né test
- Không có `skip`, `only`, `todo`, `xit`, `xdescribe`, `@Ignore`, `@Disabled` trong `tests/`, `app/`, `lib/`.
- Không file test nào bị xóa so với `25a4c15`.
- Có sửa 2 file test cũ: `tests/todo-mutations.test.ts` (+7/−2 dòng) và `tests/todo-workspace.test.tsx` (+15/−8 dòng). Đây là thay đổi assert và nhãn đã được reviewer vòng 1 nêu (review-r1.md). Theo `state.md`, agent tổng chuyển đánh giá này cho reviewer. Ghi chú này không đổi kết luận cổng máy.

## Ghi chú
- `todo-app/.gitignore` không còn trong `git status` và `git diff --stat 25a4c15 -- .gitignore` rỗng: file đã khớp commit gốc. Vấn đề ở r1 (toàn bộ dòng bị comment) không còn xuất hiện trong trạng thái hiện tại.
- Trạng thái git không còn `.env.local`, `node_modules/`, `.next/` ở dạng untracked. Không đọc `.env.local` (R10).
- Build có cảnh báo `package-lock.json` ngoài repo git (cấu hình môi trường, không phải lỗi code).
- Log bổ sung: không có.

## Đối chiếu tiêu chí nghiệm thu
Lưu ý: cổng máy không đối chiếu nội dung SRS với code. Mục "đã kiểm chứng" dưới đây chỉ là test có mặt và pass.

| AC | Kiểm chứng bằng | Kết quả |
|---|---|---|
| AC1 (FR-01..19, BR-01..12) | `npm test` 473/473. Test có tag ID trong tên: FR-03, FR-07, FR-10..13, FR-15..19; BR-01, BR-04..11 | Test pass. Chưa thấy tag cho FR-01, FR-02, FR-04, FR-05, FR-06, FR-08, FR-09, FR-14, BR-02, BR-03, BR-12 trong tên test. Chưa kiểm chứng tự động đầy đủ. Cần reviewer đối chiếu |
| AC2 (AC-01..17, TC-01..15) | Tag trong test: AC-01..14, AC-16, AC-17; TC-01..15 | Test pass. AC-15 không có tag. Phần "Không chọn" và ưu tiên/danh mục null có test trong `tests/todo-workspace-v1.test.tsx` (dòng ~93), chưa chứng minh đủ AC-15 |
| AC3 (migration mới) | `tests/migration-v1.test.ts` pass. Đọc file migration `supabase/migrations/20260108000000_todos_status_priority_category_start.sql`: có `add column`, `check` cho status, priority, category, start_at (BR-05), `update` chuyển dữ liệu cũ, `grant update (status, priority, category, start_at)`, ghi "Không đổi RLS" | Test pass. Không chạy migration thật (không gọi Supabase, R12). Không có kiểm chứng tự động cho việc RLS không đổi ngoài đọc file |
| AC4 (test mock TC-01..15, D1, D2; test cũ pass, không nới assert) | Test TC-01..15 có tag. D2 "Quá hạn": `tests/todo-workspace-v1.test.tsx` dòng ~176, 282, 288, 304 và `tests/todo-views-v1.test.ts`. D1 "Không chọn": `tests/todo-workspace-v1.test.tsx` dòng ~93–116. Test cũ: 473 pass; 2 file cũ có sửa assert (xem Dấu hiệu né test) | Test mới pass. Việc sửa assert test cũ chờ reviewer đánh giá theo R6 |
| AC5 (build, test, lint) | `r2-build.log` exit=0, `r2-test.log` exit=0, `r2-lint.log` exit=0 | PASS |
| AC6 (README, SRS 06, SRS 02, SRS README) | Không có lệnh kiểm tra tài liệu (PROJECT.md ghi "không có") | Chưa có kiểm chứng tự động. Không đọc nội dung tài liệu trong vòng này |

## Ghi chú môi trường
- Lệnh cài đặt bỏ qua theo yêu cầu. `node_modules/` đã có.
- Không chạy lại vì không có lệnh fail và test không chập chờn.
