# Cổng máy — TASK-003 — vòng 2

VERDICT: PASS

## Lệnh đã chạy (trong todo-app/, nhánh task/TASK-003)
| Bước | Lệnh | Mã thoát | Tóm tắt | Log |
|---|---|---|---|---|
| build | `npm run build` | 0 | Thành công; cảnh báo duy nhất: Next bỏ qua package-lock.json ở thư mục cha (ngoài repo) | logs/r2-build.log |
| test | `npm test` | 0 | 21 file, 319 test pass | logs/r2-test.log |
| test (chi tiết) | `npx vitest run --reporter=verbose` | 0 | 319 pass, dùng để so tên test | logs/r2-test-verbose.log |
| lint | `npm run lint` | 0 | Không cảnh báo, không lỗi | logs/r2-lint.log |
| build (biến rỗng) | 6 biến NEXT_PUBLIC_SUPABASE_*, GOOGLE_* đặt rỗng, `npm run build` | 0 | Thành công | logs/r2-extra-build.log |
| test (biến rỗng) | như trên, `npm test` | 0 | 21 file, 319 test pass | logs/r2-extra-test.log |
| tài liệu | không có lệnh (PROJECT.md) | bỏ qua | | |

## Lỗi
Không có.

## Kiểm riêng các mục vòng 2
- (a) auth-confirm-route: pass các ca next chứa tab, LF, CR, `//`, `/\`, URL tuyệt đối. Dòng r2-test-verbose.log: 224 (https://evil.example/x), 225 (`//evil.example`), 226 (`/\evil.example`), 229 (`/\t/evil.example`), 230 (`/\n/evil.example`), 231 (`/\r/evil.example`), 232 (`/\t\evil.example`). Còn có ca `evil.example`, `javascript:alert(1)`, `/trang-khac`, `/`.
- (b) "refresh token: tranh chấp với ngắt liên kết > ngắt liên kết giữa lúc làm mới: không ghi token vào dòng đã tắt, dừng đồng bộ, không gọi Calendar": pass, r2-test-verbose.log dòng 197. Test kèm theo "lệnh ghi token sau refresh có điều kiện enabled=true": pass, dòng 198.
- (c) tests/forgot-password-ui.test.tsx: 8/8 pass (dòng 295-302 của log chi tiết, ví dụ 295 "/login có liên kết 'Quên mật khẩu?'", 297 "error=invalid_link").

## So sánh với vòng 1 (r1-test-verbose.log: 304 test, 20 file; vòng 2: 319 test, 21 file)
Danh sách tên đối chiếu: logs/r2-names-r1.txt, logs/r2-names-r2.txt. Chênh lệch: 304 - 6 + 21 = 319.
Biến mất hoặc đổi tên (6 test, tất cả trong auth-confirm-route.test.ts > GET /auth/confirm):
1. "next là đường dẫn nội bộ khác: được giữ": xoá hẳn (không có test tương ứng). Đúng như coder khai.
2-6. Năm test `next trỏ ra ngoài "<giá trị>": dùng /reset-password` với giá trị `//evil.example`, `/\evil.example`, `evil.example`, `https://evil.example/x`, `javascript:alert(1)`: đổi tên thành `next="<giá trị>" bị bỏ qua: luôn chuyển tới /reset-password của chính origin` (cùng 5 giá trị, vẫn có mặt và pass). Coder không khai điểm này là đổi tên, chỉ khai "thay bằng bảng 11 giá trị".
Kết luận: chỉ MỘT test bị xoá thật sự (đúng như khai); 5 test còn lại đổi tên, không mất. Không test nào ngoài file auth-confirm-route biến mất hoặc đổi tên.
Test mới (21): 11 ca bảng next (trong đó 6 là đổi tên ở trên, nên 5 mới: `/`, `/\n/`, `/\r/`, `/\t/`, `/\t\`, `/trang-khac` tính cả = 6 ca mới, xem dưới), 8 test forgot-password-ui, 2 test tranh chấp ngắt liên kết. Ghi chú: 11 ca bảng gồm 5 đổi tên + 6 mới; 6 + 8 + 2 = 16 mới, 16 + 5 = 21 mục "r2 only" (khớp danh sách comm).

## Dấu hiệu né test
- Không có `.skip`, `.only`, `.todo`, `xit`, `xdescribe`, `xtest`, `fit` trong tests/ (grep; hai kết quả `...todo,` ở google-calendar-event.test.ts:163,184 là spread object, không phải test).
- Một test bị xoá có lý do nêu trong handoff (hành vi bị loại theo quyết định của agent tổng); bảng thay thế assert chặt hơn (origin, pathname, search). Không coi là né test, nhưng agent tổng cần xác nhận quyết định (R6).
- tests/helpers/fake-supabase.ts có sửa (update trên bảng connections giờ tôn trọng bộ lọc `.eq`); thay đổi này làm fake sát Postgres hơn chứ không nới lỏng, nhưng nằm ngoài danh sách file nêu tên của coder. Tôi không đọc diff chi tiết; reviewer nên xem.

## Kiểm khác
- package.json và package-lock.json của todo-app: `git diff f5c694e -- package.json package-lock.json` rỗng (exit 0), không đổi.
- Không file "use client" nào (11 file trong app/, lib/) chứa chữ "supabase" (grep exit 123 = không khớp).
- Không đọc/ghi file .env*.

## Đối chiếu tiêu chí nghiệm thu
Nội dung AC-01..AC-09 và AC-B1..AC-B7 tôi không đọc lại từng dòng trong plan; bảng dưới chỉ ghi các mục coder nêu và có test tự động. Các AC khác không được tôi xác nhận lại ở vòng này; kết quả chung vòng 1 và 319 test pass vòng 2 chỉ chứng minh không hồi quy.
| AC | Kiểm chứng bằng | Kết quả |
|---|---|---|
| AC-B2 (liên kết xác nhận không chuyển hướng ra ngoài) | auth-confirm-route.test.ts bảng 11 ca; forgot-password-action.test.ts | Pass |
| AC-B6 (giao diện quên mật khẩu) | forgot-password-ui.test.tsx 8 test | Pass |
| AC-05 (sau khi ngắt không còn request đồng bộ mới) | google-calendar-sync.test.ts: 2 test tranh chấp + test cũ | Pass |
| Build/lint sạch, biến môi trường rỗng không làm hỏng build/test | r2-build, r2-lint, r2-extra-* | Pass |
| Các AC còn lại (AC-01..04, 06..09, AC-B1, B3..B5, B7) | không đối chiếu từng mục ở vòng này | Chưa xác nhận trong vòng này; hành vi thật trên Supabase/Google, cấu hình email Supabase, README: không kiểm được bằng máy |

## Ghi chú môi trường
Node/npm cục bộ; test dùng mock, không gọi dịch vụ ngoài. Cảnh báo build: lockfile ở thư mục cha bị bỏ qua (không ảnh hưởng). Không chạy lại lượt flaky vì mọi lượt đều pass.
