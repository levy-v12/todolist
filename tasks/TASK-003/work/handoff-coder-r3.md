# Bàn giao coder — TASK-003 — vòng 3

## Hạng mục
Sửa luồng popup liên kết Google Calendar bị hỏng do COOP same-origin của accounts.google.com.

## Đã làm
| File | Thay đổi | Lý do |
|---|---|---|
| `lib/google-calendar-popup.ts` | Thêm hằng `GOOGLE_CALENDAR_CHANNEL`. Script trang popup: postMessage tới opener (nếu còn) + BroadcastChannel cùng tên kênh (đóng kênh sau 1s), rồi thử `window.close()`; mỗi bước bọc try/catch riêng. Thêm dòng "Bạn có thể đóng cửa sổ này và quay lại Todo Note." | Opener null sau COOP nên postMessage không tới |
| `app/google-calendar-modals.tsx` | `GoogleConnectWindowModal`: bỏ bộ đếm dựa `popup.closed`; nghe thêm BroadcastChannel (đóng khi unmount); `handleResult` chỉ xử lý khi còn đang chờ nên kết quả trùng bị bỏ; nút chính khi chờ thành "Mở lại cửa sổ cấp quyền Google" (không còn disabled), thêm dòng trạng thái hướng dẫn mở lại/Huỷ; dọn popup khi unmount không đọc `closed` | AC-R3-1,2,3 |
| `tests/todo-workspace.test.tsx` | Thay test "đóng popup mà chưa cấp quyền" (khẳng định hành vi sai) bằng test hồi quy `closed=true`; thêm test BroadcastChannel thành công/lỗi, trùng hai đường, đóng kênh khi unmount | AC-R3-2,4 |
| `tests/google-calendar-popup.test.ts` (mới) | Chạy script trang popup với opener null / còn opener / lỗi close / không có BroadcastChannel | AC-R3-1,4 |

Thay test cũ ở dòng "đóng popup mà chưa cấp quyền": test đó khẳng định chính hành vi bị yêu cầu loại bỏ (AC-R3-2), nên đổi chứ không nới lỏng.

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở | Test |
|---|---|---|
| R3-1 | popup.ts script; modals `handleResult` + `BroadcastChannel` | popup.test (opener null); workspace test BroadcastChannel thành công/lỗi |
| R3-2 | modals: đã xoá interval đọc `popup.closed` | workspace "popup.closed trả true..." (tiến 5s, không có alert) |
| R3-3 | modals: nút mở lại + Huỷ khi chờ | cùng test trên (mở lại gọi `open` lần 2, Huỷ đóng modal và gọi `popup.close`) |
| R3-4 | các test trên | "chỉ xử lý một lần" (1 postMessage + 2 broadcast → refresh 1 lần, 1 thông báo) |
| R3-5 | — | npm test 327 pass, lint sạch, build ok |

## Hành vi giao diện đã đổi (cho doc-editor)
- Không còn thông báo "Bạn đã đóng cửa sổ cấp quyền Google..." và không tự phát hiện người dùng đóng popup.
- Khi đang chờ: nút đổi nhãn thành "Mở lại cửa sổ cấp quyền Google" (bấm được, mở lại/đưa popup lên); có dòng "Đang chờ xác thực Google..." kèm hướng dẫn; nút Huỷ đóng cửa sổ liên kết (và thử đóng popup).
- Kết quả về qua postMessage hoặc BroadcastChannel (cùng origin), xử lý một lần.
- Trang popup có dòng "Bạn có thể đóng cửa sổ này và quay lại Todo Note." vì `window.close()` có thể bị chặn.
- Nếu người dùng đóng popup mà không cấp quyền: modal vẫn ở trạng thái chờ, người dùng bấm mở lại hoặc Huỷ.

## Tự kiểm
- AC: đạt, xem bảng.
- git status: file sửa trong vòng này chỉ gồm 4 file trên (repo còn nhiều thay đổi chưa commit từ các vòng trước).
- Test: đạt, có test cho mỗi hành vi mới. Chưa chạy test hồi quy trên code cũ (không stash được vì cây làm việc chưa commit); đánh giá bằng đọc: bộ đếm cũ sẽ báo lỗi sau ~900ms với closed=true.
- Lệnh: `npm test` 327 pass (22 file); `npm run lint` không lỗi; `npm run build` thành công.
- Code tạm/TODO/log: không có.
- Danh sách cần sửa: không áp dụng (đầu việc mới của vòng 3).

## Lệnh đã chạy
| Lệnh | Kết quả |
|---|---|
| `npm test` | 327 pass |
| `npm run lint` | sạch |
| `npm run build` | thành công |

## Bị chặn / Chưa làm được
- Chưa kiểm với Google thật (R12): chưa xác nhận BroadcastChannel tới được cửa sổ chính khi popup thực sự đi qua COOP, và `window.close()` có bị chặn hay không trên các trình duyệt (Safari cũ không đủ BroadcastChannel: lúc đó chỉ còn nút mở lại/Huỷ, kết quả không về được).
- Chưa cập nhật SRS/README (doc-editor làm; R17).

## Câu hỏi
Không.

## Phát hiện thêm ngoài phạm vi
- Nếu popup quay về khi người dùng đã bấm Huỷ (modal unmount), kết quả bị bỏ, kể cả khi server đã lưu kết nối; lần tải sau toggle sẽ phản ánh đúng trạng thái server.
