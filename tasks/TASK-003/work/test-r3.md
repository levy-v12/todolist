# Cổng máy — TASK-003 — vòng 3

VERDICT: PASS

## Lệnh đã chạy
| Bước | Lệnh | Mã thoát | Tóm tắt | Log |
|---|---|---|---|---|
| Cài đặt | không chạy | - | Không đổi phụ thuộc, node_modules đã có | - |
| Build | `npm run build` | 0 | Thành công, không xung đột `.next` với dev server cổng 3000. 1 cảnh báo: Next bỏ qua package-lock.json ngoài repo git | `logs/r3-build.log` |
| Test | `npm test` | 0 | 22 file, 327/327 test pass | `logs/r3-test.log` |
| Lint | `npm run lint` | 0 | Không lỗi, không cảnh báo | `logs/r3-lint.log` |
| Test chi tiết (phụ) | `vitest run --reporter=verbose` 2 file | 0 | Lấy tên test | `logs/r3-test-verbose.log` |
| Kiểm tra tài liệu | không có | - | Bỏ qua theo PROJECT.md | - |

## Lỗi
Không có.

## Dấu hiệu né test
- Không có `.skip`, `.only`, `xit`, `xdescribe` trong `tests/` (grep).
- `git diff --stat tests`: `todo-workspace.test.tsx` +487/-38, `auth-routes.test.ts` +20. Dòng `it(` bị bỏ duy nhất trong diff: "vào Cài đặt => bật toggle ... liên kết thành công" (nhiều khả năng đổi tên; chưa đối chiếu tên mới). Test "đóng popup mà chưa cấp quyền" bị thay bằng test hồi quy `closed=true`, đúng như handoff (khẳng định hành vi bị yêu cầu loại bỏ). Không thấy test bị xoá để pass.
- Số test: 319 (r2) lên 327 (r3).
- Chưa chạy test hồi quy trên code cũ để chứng minh nó fail (cây chưa commit).

## Đối chiếu tiêu chí nghiệm thu
| AC | Kiểm chứng bằng | Kết quả |
|---|---|---|
| AC-01..AC-09 của yêu cầu | Như `test-r2.md`; vòng này 327/327 test, build, lint đạt, không có test nào của vòng trước thành fail | Đạt ở cổng máy. AC-09 (tài liệu): không có lệnh kiểm tra, không đánh giá ở đây |
| AC-R3-1 | `tests/google-calendar-popup.test.ts` > "opener null (COOP): vẫn phát qua BroadcastChannel đúng tên kênh, rồi thử đóng cửa sổ"; `tests/todo-workspace.test.tsx` > "kết quả thành công tới qua BroadcastChannel (opener null): báo thành công, làm mới dữ liệu" và "kết quả lỗi tới qua BroadcastChannel: hiện đúng thông báo, toggle vẫn tắt" | Đạt (mock, không qua Google/COOP thật) |
| AC-R3-2 | `tests/todo-workspace.test.tsx` > "popup.closed trả true (COOP tách nhóm): không báo 'đã đóng cửa sổ', vẫn chờ và cho mở lại hoặc huỷ"; grep "Bạn đã đóng" trong `app lib tests` không còn kết quả, `app/google-calendar-modals.tsx` không còn đọc `popup.closed` | Đạt |
| AC-R3-3 | Cùng test hồi quy trên (mở lại, Huỷ) | Đạt |
| AC-R3-4 | BroadcastChannel: 3 test workspace trên + "kết quả tới qua cả postMessage và BroadcastChannel: chỉ xử lý một lần" + "đóng cửa sổ liên kết: đóng BroadcastChannel của cửa sổ chính" (file `tests/todo-workspace.test.tsx`); phía popup phát: các test trong `tests/google-calendar-popup.test.ts` ("còn opener: gửi cả postMessage lẫn BroadcastChannel", "window.close ném lỗi hoặc không có BroadcastChannel...", "nội dung trang nói người dùng có thể đóng cửa sổ; payload không chứa token"); hồi quy AC-R3-2 là test "popup.closed trả true..." | Đạt |
| AC-R3-5 | build 0, lint 0, test 327/327 | Đạt |

## Ghi chú môi trường
- Dev server cổng 3000 vẫn chạy, không đụng. `npm run build` chạy xong không lỗi, không thấy xung đột `.next`.
- Không đọc `.env*`, không gọi Supabase/Google thật; test dùng mock.
- Chưa có kiểm chứng tự động trên trình duyệt thật cho hành vi COOP và `window.close()`: chỉ mô phỏng bằng mock (handoff cũng ghi chưa kiểm).
- `state.md` ghi vòng hiện tại 2; không thuộc quyền tester sửa.
