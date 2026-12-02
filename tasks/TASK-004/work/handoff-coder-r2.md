# Bàn giao coder — TASK-004 — vòng 2

## Hạng mục
1 — Migration, Server Action, lọc/sắp xếp/dashboard, giao diện, test (chỉ sửa theo danh sách vòng 2).

## Đã làm
| File | Thay đổi | Lý do |
|---|---|---|
| `todo-app/app/actions.ts` | `updateTodoDetails`: đọc thêm `start_at` ở truy vấn `existing` (đã lọc `id` + `user_id`); khi không gửi `start_at` và dòng tồn tại thì `validateDateRange(existing.start_at, due_at)`, lỗi "Ngày bắt đầu phải trước hoặc bằng hạn." | Mục 1 |
| `todo-app/tests/todo-v1-actions.test.ts` | Thêm 3 test: từ chối khi hạn < start_at lưu (không ghi); chấp nhận khi hạn = start_at; đọc dòng lọc đúng `id`, `user_id` | Mục 1 |
| `todo-app/tests/todo-workspace-v1.test.tsx` | `NOW` neo 12:00 hôm nay (giờ địa phương) thay vì `Date.now()` | Mục 2 |

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở | Test kiểm chứng |
|---|---|---|
| AC1, AC4, AC5 | Đã đáp ứng từ r1; r2 chỉ bổ sung BR-05 ở đường cập nhật không gửi `start_at` (`app/actions.ts` khối "Không gửi start_at") | `tests/todo-v1-actions.test.ts` (3 test mới), toàn bộ suite pass |

## Xử lý danh sách cần sửa
| Mục | Đã sửa thế nào | Ở đâu |
|---|---|---|
| 1 | Đọc `start_at` hiện có để kiểm. Chiều ngược lại (chỉ gửi `start_at` không gửi `due_at`) không phát sinh: `due_at` luôn được đọc từ form (rỗng = null) và ghi đè, nên đã được kiểm sẵn | `app/actions.ts`, `tests/todo-v1-actions.test.ts` |
| 2 | Neo `NOW` ở 12:00 hôm nay, không còn lệch nửa đêm. Không dùng fake timer | `tests/todo-workspace-v1.test.tsx` dòng ~43 |

## Tự kiểm
- AC đáp ứng ở đâu: đạt (xem trên).
- git status chỉ trong phạm vi: đạt, chỉ file trong `todo-app/`, không đụng README.md/.env*/.gitignore (README.md đang `M` từ vòng trước, không do vòng này sửa).
- Test kiểm chứng: đạt, 3 test mới (test từ chối sẽ fail trên code cũ vì code cũ không so với start_at lưu).
- Lệnh đã chạy: đạt (bảng dưới).
- Code tạm/log/TODO: không có.
- Danh sách cần sửa: đạt, 2/2 mục.

## Lệnh đã chạy
| Lệnh | Kết quả |
|---|---|
| `npm test` | 27 file, 473 test pass |
| `npm run lint` | Không có lỗi |
| `npm run build` | Thành công |

## Bị chặn / Chưa làm được
Không có.

## Câu hỏi
Không có.

## Phát hiện thêm ngoài phạm vi
- Mock `fake-supabase.ts` bỏ qua bộ lọc `user_id` khi khớp dòng (`|| c === "user_id"`), nên test lọc `user_id` phải dùng client mock riêng như test mới.
- SRS/README chưa cập nhật trong vòng này: hành vi BR-05 đã được mô tả từ r1; nếu SRS chưa nêu trường hợp "không gửi start_at" thì doc-editor bổ sung.
