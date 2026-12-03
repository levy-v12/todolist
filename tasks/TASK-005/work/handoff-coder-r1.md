# Bàn giao coder — TASK-005 (mã suy đoán, lời giao không nêu mã) — vòng 1

## Hạng mục
Bỏ phần tài khoản/cài đặt/toggle sidebar khỏi header; menu tài khoản ở sidebar; dời chỉ báo dev Next.js.

## Đã làm
| File | Thay đổi | Lý do |
|---|---|---|
| todo-app/app/todo-workspace.tsx | Xoá khỏi header: nút toggle sidebar (aria-expanded), nút "Mở cài đặt", khối email, form đăng xuất. Khối tài khoản sidebar thành nút `aria-haspopup="menu"` + `aria-expanded`, mở menu phía trên có `<form action={signOut}>` nút "Đăng xuất". State `isAccountMenuOpen`, ref, effect đóng bằng Escape/mousedown ngoài, có cleanup. Thêm import `useRef`. | Yêu cầu 1, 2 |
| todo-app/next.config.ts | `devIndicators: { position: "top-right" }` | Yêu cầu 3. Đã kiểm `node_modules/next/dist/server/config-shared.d.ts:1537` có `position` gồm 'top-right' |
| todo-app/tests/todo-workspace.test.tsx | Xem mục assert đã đổi; thêm 3 test mới | Yêu cầu 4 |

SettingsIcon, LogOutIcon, openSettings vẫn dùng (sidebar), nên không xoá import.

## Assert đã đổi
1. Test "hiển thị sidebar...": bỏ assert `within(header).getByText(email)` và `getByRole("button",{name:/Đăng xuất/})` trong header (hành vi đã bị xoá theo yêu cầu). Ý kiểm "không còn" chuyển sang test mới. Giữ assert banner và nút "Thêm note".
2. Helper `openSettings` (khối Cài đặt): `getByRole("button",{name:"Mở cài đặt"})` thành `{name:"Cài đặt"}` (nút header đã xoá; nút sidebar có aria-label "Cài đặt"). Đây là một dòng, dùng chung cho mọi test cài đặt.

## Test mới
- Header không còn nút cài đặt, email, đăng xuất, nút thanh bên, không có phần tử `[aria-expanded]`.
- Bấm khối tài khoản mở menu có "Đăng xuất" (type submit); Escape đóng; mousedown ngoài đóng.
- Sidebar thu gọn vẫn mở được menu.

## Đối chiếu tiêu chí nghiệm thu
| AC | Đáp ứng ở | Test |
|---|---|---|
| 1 | todo-workspace.tsx header | test "thanh trên không còn..." |
| 2 | todo-workspace.tsx khối `accountMenuRef`, effect | 2 test menu |
| 3 | next.config.ts | không có (cấu hình); tsc --noEmit sạch |

## Tự kiểm
- AC đáp ứng: đạt, như bảng trên.
- git status (todo-app): chỉ file trong phạm vi, cộng thay đổi có sẵn README.md, app/layout.tsx, tests/layout-hydration.test.ts (không phải của tôi).
- Test kiểm chứng: đạt.
- Test/lint đã chạy: đạt, xem dưới.
- Code tạm/log/TODO: không có.

## Lệnh đã chạy
| Lệnh | Kết quả |
|---|---|
| npx vitest run tests/todo-workspace.test.tsx | exit 0, 28 pass |
| npm run lint | exit 0 |
| npm test | exit 0, 28 file, 477 pass |
| npx tsc --noEmit | không lỗi |

## Bị chặn / Chưa làm được
Không. Chưa kiểm bằng mắt vị trí menu/chỉ báo trên trình duyệt. Tài liệu (SRS/README) thuộc doc-editor.

## Câu hỏi
Mã task: tôi dùng TASK-005; agent tổng đổi tên thư mục nếu khác.

## Phát hiện thêm ngoài phạm vi
Không.
