# Kế hoạch — TASK-004

Hai hạng mục, nối tiếp vì tài liệu phụ thuộc code.

| # | Hạng mục | Agent | File được sửa | AC |
|---|---|---|---|---|
| 1 | Migration, Server Action, lọc/sắp xếp/dashboard, giao diện, test | `coder` | `todo-app/` trừ `README.md`, `.env*`, `.gitignore` | AC1, AC2, AC3, AC4, AC5 |
| 2 | README và SRS | `doc-editor` | `todo-app/README.md`, `docs/srs/06-cong-viec-v1.md`, `docs/srs/02-todo.md`, `docs/srs/README.md` | AC6 |

Ghi chú 2026-12-02: trước task, agent tổng commit phần TASK-003 còn treo thành `25a4c15` trên `task/TASK-003` theo lựa chọn của người dùng; `.gitignore` của `todo-app` đang bị comment toàn bộ (thay đổi của người dùng, chưa commit, ngoài phạm vi).

## Quyết định người dùng (2026-12-02, sau vòng 1)

- Sửa 2 mục "nên sửa" còn tồn của review-r1 (mục 1, 2; mục 3 đã kiểm, không cần sửa), giao `coder` ở vòng 2.
- Cho phép commit trên nhánh `task/TASK-004` sau khi đạt. Thay cho "Cho phép commit: không" trong request.md (agent tổng không sửa request.md, R4/R14). Commit chỉ gồm file của task; không gồm `.gitignore`, `.env*`, `.next/`, `node_modules/`, `next-env.d.ts`, `tsconfig.tsbuildinfo`.
