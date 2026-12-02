# Bàn giao doc-editor — TASK-003 — vòng 3

## Hạng mục
Cập nhật SRS 03 và README cho luồng popup liên kết Google Calendar sau khi sửa lỗi COOP (R17).

## Đã làm
| File | Thay đổi | Đối chiếu với code ở |
|---|---|---|
| `docs/srs/03-google-calendar.md` | Mục 5 (dòng 58-59): hành vi khi chờ, trang popup. FR-08 viết lại, thêm FR-19 (dòng 75-76). NFR Popup (dòng 95). Mục 8 bước 3 và 6 (107, 110). AC-03 bỏ "đóng popup", thêm AC-09, AC-10. Mục 11: bỏ thông báo "Bạn đã đóng cửa sổ...", thêm 2 câu mới. Mục 13.1 nêu kênh `BroadcastChannel`. TC-03 sửa, thêm TC-29, TC-30. Mục 15.1 thêm 3 giới hạn. Version 1.1, thêm dòng Change Log 27/11/2026 | `google-calendar-modals.tsx:288-354` (waitingRef, handleResult, BroadcastChannel), `:451-456` (dòng chờ), `:481-483` (nhãn nút); `google-calendar-popup.ts:6,52,55-70` (kênh, dòng nhắc, postMessage + BroadcastChannel + close) |
| `todo-app/README.md` | Mục "Bật": bước 3-4 sửa, thêm bước 5 và đoạn "Giới hạn". Mục "Luồng cấp quyền" bước 8 | cùng hai file trên |

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở |
|---|---|
| AC-R3-D1 | SRS `03-google-calendar.md`: dòng 58-59, 75-76, 95, 107, 110, AC-09/10, TC-29/30; README dòng 209-211, 248 |
| AC-R3-D2 | Grep "đóng popup", "đã đóng cửa sổ", "tự đóng" trong cả hai file: mọi câu còn lại khớp code (đã đọc lại kết quả grep) |
| AC-R3-D3 | SRS mục 15.1 (3 gạch đầu dòng mới: không có BroadcastChannel, huỷ rồi popup vẫn hoàn tất, chưa kiểm với Google thật); README đoạn "Giới hạn" sau bước 5 |

## Xử lý danh sách cần sửa (từ vòng 2)
Không áp dụng (đầu việc mới của vòng 3).

## Tự kiểm
- AC: đạt, xem bảng.
- Đối chiếu code: đạt, nhãn, câu chữ, tên kênh lấy nguyên văn từ code.
- Tên hàm, đường dẫn, tên kênh `todo-note-google-calendar`: đạt, có ở `lib/google-calendar-popup.ts:6`.
- Liên kết nội bộ: đạt, không thêm liên kết mới.
- Chỗ khác nhắc cùng thông tin: đạt, đã grep SRS 03 và README; SRS 01, 02 chưa grep chủ đề này (thuộc phạm vi ngoài).
- git status: đạt, chỉ sửa 2 file trong phạm vi và file bàn giao này.
- Vòng 2 trở đi: không áp dụng.

## Bị chặn / Chưa làm được
Không. Lưu ý: dòng "Status" đầu SRS (đã có từ trước) vẫn ghi "chưa chạy với Google thật"; giữ nguyên.

## Câu hỏi
Không.

## Phát hiện thêm ngoài phạm vi
- Dòng Change Log 1.0 ghi "18 FR, 8 AC, 28 TC"; sau 1.1 là 19 FR, 10 AC, 30 TC. Dòng 1.0 giữ nguyên vì là lịch sử.
- Kết quả bị bỏ khi đã Huỷ (coder đã ghi): ghi vào SRS 15.1 như giới hạn.
