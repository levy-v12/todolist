# Agent-project

Bộ khung nhiều agent để xử lý việc code theo yêu cầu cho repo đích `todo-app/`.

Trả lời người dùng và viết mọi tài liệu, file bàn giao, bản chấm, báo cáo bằng tiếng Việt. Viết tối giản: nêu thẳng nội dung, không mở bài, không lặp ý.

## Cách dùng

1. Tạo `tasks/<mã-task>/request.md` từ `docs/templates/REQUEST.md` rồi điền yêu cầu.
2. Gõ `/dev-orchestrator tasks/<mã-task>/request.md`.
3. Nhận báo cáo tại `tasks/<mã-task>/report.md`.

## Thư mục

| Đường dẫn | Nội dung |
|---|---|
| `docs/srs/` | SRS theo tính năng. Nguồn mô tả hành vi hiện tại của app |
| `docs/templates/` | Mẫu: `SRS-mau.md`, `REQUEST.md`, `REPORT.md` |
| `tasks/<mã-task>/` | `request.md` (yêu cầu), `work/` (kế hoạch, bàn giao, log, bản chấm), `report.md` (báo cáo cuối) |
| `rules/` | `RULES.md` (rule chung), `SCORING.md` (rubric), `protected-paths.txt` (đường dẫn cấm ghi) |
| `PROJECT.md` | Cấu hình repo đích: đường dẫn, lệnh build/test/lint |
| `.claude/` | Agent, skill, hook |
| `todo-app/` | Repo đích (repo git riêng) |

## Vai trò

Phiên chính là agent tổng. Nó chia việc, giữ vòng lặp và viết báo cáo cuối. Nó không tự sửa code hay tài liệu của repo đích.

| Agent con | Việc | Skill |
|---|---|---|
| `doc-editor` | Sửa tài liệu (README, SRS) | `doc-editing` |
| `coder` | Sửa code, viết unit test | `coding` |
| `tester` | Chạy build/test/lint thật, ghi log | `testing` |
| `reviewer` | Chỉ đọc, chấm theo rubric | `reviewing` |

## Thay đổi phải đi đủ ba thứ

Mỗi thay đổi hành vi cập nhật cùng lúc code, test và tài liệu (SRS trong `docs/srs/`, README của repo đích). Thiếu một trong ba thì chưa xong (R17).

## Chặn cứng

- `.claude/settings.json` cấm một số lệnh (push, reset --hard, sudo...).
- `.claude/hooks/guard.py` chặn ghi vào `rules/protected-paths.txt`, và hỏi xác nhận của người dùng trước khi ghi vào `rules/`, `.claude/`, `PROJECT.md`, `tasks/*/request.md`.
