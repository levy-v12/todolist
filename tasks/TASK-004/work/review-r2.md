# Bản chấm — TASK-004 — vòng 2

VERDICT: PASS
SCORE: 96/100
BLOCKERS: không có

## Điểm
| Tiêu chí | Điểm | Tối đa | Lý do trừ (kèm dẫn chứng) |
|---|---|---|---|
| C1 Đúng yêu cầu | 30 | 30 | Lỗi vòng 1 đã sửa. `app/actions.ts` đọc thêm `start_at` ở truy vấn `existing` (lọc `id` + `user_id`). Khi không gửi `start_at`, code gọi `validateDateRange(existing.start_at, due_at)` và trả "Ngày bắt đầu phải trước hoặc bằng hạn." Hành vi này khớp BR-05 của SRS 06 dòng 119. Chiều ngược lại (chỉ gửi `start_at`) đã được kiểm sẵn vì `due_at` luôn được đọc từ form. |
| C2 Đúng phạm vi | 15 | 15 | `git status` chỉ có file trong `todo-app/`. Vòng 2 chỉ sửa `app/actions.ts` và 2 file test. `.gitignore` đã khớp commit gốc (r2-gitstatus.log). Không đụng `.env*`. |
| C3 Chất lượng code | 18 | 20 | Giữ nguyên 2 điểm trừ nhỏ của vòng 1: "Quá hạn" tính bằng `new Date()` lúc render (có thể lệch khi hydrate); `updateTodoDetails` lặp ba khối `has → validate → fail`. Chỗ sửa vòng 2 gọn, tái dùng `validateDateRange`, không gây lỗi mới. Khi `existing` là null (dòng không tồn tại) thì bỏ qua kiểm, và phía sau vẫn có update lọc `user_id`. Chấp nhận được. |
| C4 Test | 19 | 20 | Mục 2 đã sửa: `NOW = new Date().setHours(12, 0, 0, 0)` (`tests/todo-workspace-v1.test.tsx` ~dòng 43), hết lệch nửa đêm. Thêm 3 test ở `tests/todo-v1-actions.test.ts:188, 201, 210`: từ chối khi hạn < `start_at` lưu và không ghi; chấp nhận khi hạn = `start_at`; đọc dòng lọc đúng `id`/`user_id`. Test từ chối chắc chắn fail trên code cũ. -1: AC-15 vẫn chỉ kiểm văn bản SQL (giới hạn R12, giữ như vòng 1). |
| C5 Tài liệu | 10 | 10 | Điểm trừ vòng 1 đã xử lý. Mục 3: `docs/srs/02-todo.md:143` khớp `app/actions.ts:269` (agent tổng đã kiểm). BR-05 trong SRS 06 nêu "có cả hai thì start_at ≤ due_at". Hành vi vòng 2 chỉ làm code khớp đúng câu này, nên không cần sửa tài liệu. |
| C6 Bàn giao | 4 | 5 | `handoff-coder-r2.md` đủ mục, có `file:dòng`, nêu rõ việc ngoài phạm vi (mock `fake-supabase.ts` bỏ qua lọc `user_id`). -1: ô "Phát hiện thêm" ghi rằng nếu SRS chưa nêu trường hợp "không gửi start_at" thì doc-editor bổ sung, nhưng không tự kiểm. Tôi đã kiểm, không cần bổ sung. |

## Tiêu chí nghiệm thu
| AC | Kết quả | Ở đâu trong diff | Kiểm chứng |
|---|---|---|---|
| AC1 (FR-01..19, BR-01..12) | Đạt | Như vòng 1. Vòng 2 bổ sung BR-05 ở đường update không gửi `start_at` (`app/actions.ts`, khối sau truy vấn `existing`). | `r2-test.log`: 473/473 pass. |
| AC2 (AC-01..17) | Đạt | Không đổi so với vòng 1. | Test như review-r1. |
| AC3 (migration) | Đạt | Không đổi. | `tests/migration-v1.test.ts`. Không chạy Postgres thật (R12). |
| AC4 (TC-01..15, D1, D2; test cũ không nới) | Đạt | 3 test mới ở `tests/todo-v1-actions.test.ts`. Sửa test cũ vẫn như đánh giá R6 của vòng 1: không skip/only, không xoá test. | test-r2.md mục "Dấu hiệu né test": không có dấu hiệu né. |
| AC5 (build/test/lint) | Đạt | — | `logs/r2-build.log`, `r2-test.log`, `r2-lint.log` đều `exit=0`. Tôi mở `r2-test.log`: 27 file, 473 test pass. |
| AC6 (tài liệu) | Đạt | README và SRS 06/02 như vòng 1, không đổi vòng 2. | Đọc trực tiếp, khớp code. |

## Lỗi chặn
| Mã | Mô tả | Dẫn chứng |
|---|---|---|
| (không có) | Không có lỗi chặn. `.gitignore` đã khớp commit gốc. | r2-gitstatus.log, test-r2.md |

## Danh sách cần sửa
| # | Agent | File:dòng | Vấn đề | Yêu cầu sửa | Mức |
|---|---|---|---|---|---|
| (không có mục nào phải sửa) | | | Các điểm trừ còn lại (render-time `new Date()`, ba khối validate lặp, AC-15 chỉ kiểm văn bản SQL) đều là nợ nhỏ, đã ghi từ vòng 1, không cần sửa trong task này. | | |

## Kiểm lại danh sách vòng trước (từ vòng 2)
| # | Trạng thái | Ghi chú |
|---|---|---|
| 1 | Đã sửa | `app/actions.ts` đọc `start_at` hiện có (`select("google_event_id, start_at")`, lọc `id` + `user_id`) và gọi `validateDateRange` với `due_at` mới. `validateDateRange` xử lý đúng khi `start_at` hoặc `due_at` null (`lib/todos.ts:142-150`). Có 3 test, trong đó có test xác nhận bộ lọc. Không phát hiện lỗi mới. |
| 2 | Đã sửa | `NOW` neo 12:00 hôm nay theo giờ địa phương. Các ngày tạo `-n` giây không vượt qua nửa đêm. Không dùng fake timer nhưng giải quyết đúng vấn đề đã nêu. |
| 3 | Đã sửa (agent tổng đã kiểm) | `docs/srs/02-todo.md:143` khớp `app/actions.ts:269`. |

## Cần làm rõ
- Test cũ `tests/todo-workspace.test.tsx` đổi selector và nhãn thay vì giữ nguyên. Vẫn là điểm đã nêu ở vòng 1: tôi coi là hợp lệ vì SRS 06 đổi nhãn. Nếu chủ dự án hiểu AC4 là "không sửa một dòng nào của test cũ" thì cần quyết lại ở cấp yêu cầu.
- `docs/srs/` chưa được track nên không có diff. Tôi chỉ đọc nội dung hiện tại.

VERDICT: PASS
