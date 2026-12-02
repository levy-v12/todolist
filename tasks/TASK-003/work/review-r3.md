# Bản chấm — TASK-003 — vòng 3

VERDICT: PASS
SCORE: 97/100
BLOCKERS: không có

Sửa đúng nguyên nhân gốc. Code không còn đọc `popup.closed`. Kết quả về cửa sổ chính qua hai đường (`postMessage` khi còn opener, `BroadcastChannel` khi opener đã mất) và chỉ được xử lý một lần nhờ `waitingRef`. Khi đang chờ, người dùng mở lại được popup hoặc bấm Huỷ. SRS 03 và README khớp code. Có hai điểm trừ ở C4. Điểm thứ nhất: guard "chỉ xử lý khi đang chờ" mới thêm làm test "tin nhắn từ origin khác bị bỏ qua" không còn kiểm được việc lọc origin, nên test này rỗng. Điểm thứ hai: mục "nên sửa" của vòng 2 vẫn còn.

## Điểm
| Tiêu chí | Điểm | Tối đa | Lý do trừ (kèm dẫn chứng) |
|---|---|---|---|
| C1 Đúng yêu cầu | 30 | 30 | Không trừ. Mọi AC-R3 đều chỉ ra được chỗ đáp ứng trong diff (xem bảng AC). Các AC gốc không bị ảnh hưởng: công tắc vẫn bám trạng thái server (`app/google-calendar-modals.tsx:146` `aria-checked={googleConnection.enabled}`), nên khi đang chờ hay khi đóng popup, công tắc vẫn tắt |
| C2 Đúng phạm vi | 15 | 15 | Không trừ. Các file trong `todo-app/` có mtime sau `review-r2.md` gồm `lib/google-calendar-popup.ts`, `app/google-calendar-modals.tsx`, `tests/google-calendar-popup.test.ts`, `tests/todo-workspace.test.tsx`, `README.md` (đúng 4+1 file đã khai) và `next-env.d.ts` (do build sinh lại, không có diff so với `f5c694e`). `package.json` không đổi, không thêm thư viện |
| C3 Chất lượng code | 20 | 20 | Không trừ. Sửa đúng gốc: bỏ hẳn bộ đếm đọc `popup.closed`. Lần dọn khi unmount chỉ gọi `close()` trong try/catch (`modals.tsx:300-308`). `handleResult` dùng chung cho cả hai kênh, không lặp code (`:321-334`). Có lọc origin cho `postMessage` (`:337`). Kênh được đóng khi unmount (`:350-353`). Ở script popup, mỗi bước bọc try/catch riêng (`lib/google-calendar-popup.ts:57-69`), nên lỗi ở bước này không chặn bước sau. Các rủi ro biên ghi ở "Cần làm rõ", không trừ |
| C4 Test | 17 | 20 | -2: `tests/todo-workspace.test.tsx:496-510` "tin nhắn từ origin khác bị bỏ qua" không bấm "Tiếp tục với Google", nên `waitingRef.current` là false và tin nhắn bị bỏ ở guard `modals.tsx:322`, chưa tới bước kiểm origin `:337`. Xoá dòng `if (event.origin !== window.location.origin) return;` thì test vẫn pass. Guard này mới thêm ở vòng 3, nên vòng 3 đã làm mất độ phủ của kiểm tra origin. -1: mục "nên sửa" vòng 2 vẫn còn (`tests/google-calendar-sync.test.ts:428-450` assert `filters` chứa `["enabled", true]`) |
| C5 Tài liệu | 10 | 10 | Không trừ. SRS `03-google-calendar.md:58-59,75-76,96,107,110,150-151,171-172,210,257-259,299-301,318` và README `:209-213,248` khớp code: nhãn "Mở lại cửa sổ cấp quyền Google", dòng chờ, kênh `todo-note-google-calendar`, chỉ xử lý một lần, không đọc `popup.closed`. Cả hai file đều ghi giới hạn đã biết (không có BroadcastChannel, kết quả tới sau khi đã Huỷ, chưa thử với Google thật). Grep "đã đóng cửa sổ" không còn câu nào mô tả hành vi cũ |
| C6 Bàn giao | 5 | 5 | Không trừ. Các dòng code mà doc-editor dẫn ra khớp (`modals.tsx:288-354, 451-456, 481-483`; `popup.ts:6,52,55-70`). Log `r3-test.log` cho 22 file và 327 passed, exit=0. `r3-lint.log` và `r3-build.log` exit=0. Tên test trong `r3-test-verbose.log:5-7,19-24` khớp `test-r3.md`. Coder nêu lý do thay test cũ và ghi rõ chưa thử với Google thật. Có một câu chưa chính xác: coder viết "mở lại/đưa popup lên", nhưng sau COOP thì `window.open` theo tên không tìm thấy popup cũ (xem "Cần làm rõ" mục 2). Tài liệu không lặp câu này nên không trừ |

Tổng 97/100.

## Tiêu chí nghiệm thu
| AC | Kết quả | Ở đâu trong diff | Kiểm chứng |
|---|---|---|---|
| AC-R3-1 | Đạt | `lib/google-calendar-popup.ts:62-68`: phát qua `BroadcastChannel(GOOGLE_CALENDAR_CHANNEL)` dù opener null. `app/google-calendar-modals.tsx:343-348`: cửa sổ chính nghe cùng kênh, rồi `handleResult` xử lý cả thành công lẫn lỗi (`:324-333`) | `google-calendar-popup.test.ts:35-55` chạy đúng script do `renderPopupHtml` sinh ra với `opener: null`. `todo-workspace.test.tsx:406-455` có thành công (refresh, đóng modal, thông báo có email) và lỗi (thông báo đúng, toggle tắt, không refresh). Kết quả ở `r3-test-verbose.log:5,20,21` |
| AC-R3-2 | Đạt | Đã xoá bộ đếm đọc `popup.closed`. Trong `modals.tsx`, `closed` không còn được đọc ở đâu | `todo-workspace.test.tsx:372-404`: `closed=true`, tiến 5s bằng fake timer, không có alert hay câu "đã đóng cửa sổ". Với code cũ (bộ đếm khoảng 900ms) test này sẽ fail. Kết quả ở `r3-test-verbose.log:19` |
| AC-R3-3 | Đạt | `modals.tsx:474-485`: nút không còn bị disable, nhãn đổi khi chờ. Dòng hướng dẫn ở `:451-456`. Huỷ chạy `onClose` và cleanup gọi `popup.close()` (`:300-308`) | Cùng test `:391-403`: `open` được gọi lần 2 tới `/api/google-calendar/connect`, Huỷ đóng dialog, `popup.close` được gọi |
| AC-R3-4 | Đạt | Phía phát: `popup.ts:62-68`. Phía nhận và chống trùng: `modals.tsx:322` | Phát: `google-calendar-popup.test.ts:35-88`. Nhận: `todo-workspace.test.tsx:406-455`, dùng fake channel giao tin giữa các instance cùng tên như trình duyệt, không gọi thẳng handler. Không trùng: `:457-483` (1 postMessage và 2 broadcast cho ra `mockRefresh` đúng 1 lần, đúng 1 thông báo). Hồi quy AC-R3-2: `:372-404` |
| AC-R3-5 | Đạt | — | `r3-build.log`, `r3-lint.log`, `r3-test.log` (327/327) đều exit=0 |
| AC-R3-D1 | Đạt | SRS 03 FR-08, FR-19, NFR Popup, mục 8 bước 3 và 6, AC-09, AC-10, TC-03, TC-29, TC-30. README `:209-213,248` | Đã đối chiếu với code ở trên |
| AC-R3-D2 | Đạt | Không còn câu "Bạn đã đóng cửa sổ...". SRS `:96` nói rõ vì sao không đọc `popup.closed` | Grep SRS và README |
| AC-R3-D3 | Đạt | SRS `:299-301`, README `:213` | — |

## Lỗi chặn
| Mã | Mô tả | Dẫn chứng |
|---|---|---|
| — | Không có | — |

Trả lời ba câu hỏi được nêu riêng:

1. **BroadcastChannel và bảo mật.** Kênh chỉ thông giữa các ngữ cảnh cùng origin. Trang nào phát được vào kênh thì đã là script cùng origin, tức đã có toàn quyền như app (gọi Server Action, đọc DOM), nên kênh không mở thêm đường tấn công. Một tin giả chỉ làm hiện một câu thông báo và gọi `router.refresh()`. Công tắc vẫn đọc trạng thái từ server, và tin chỉ được xử lý khi modal đang chờ (`modals.tsx:322`), nên tin giả không đổi được trạng thái liên kết. Payload chỉ gồm `type`, `email`, `syncedCount`, `error`, `warning` (`popup.ts:26-32`), không có token. `error` và `warning` là chuỗi cố định do server sinh ra, React render dạng text, còn trang popup thoát HTML (`popup.ts:48-51`). Tin được phát tới mọi tab cùng origin, mà các tab này dùng chung cookie, tức cùng một người dùng, nên email Google không bị lộ cho bên thứ ba.
2. **Test mới kiểm hành vi thật.** `google-calendar-popup.test.ts` trích và chạy chính đoạn `<script>` mà `renderPopupHtml` sinh ra, không mock lại logic. Fake BroadcastChannel trong workspace test giao tin giữa các instance cùng tên như trình duyệt, và các assert nhắm vào kết quả người dùng thấy: thông báo, dialog đóng, `router.refresh`. Có một ngoại lệ yếu: assert `not.toMatch(/token/i)` ở `google-calendar-popup.test.ts:93` không chứng minh được gì, vì payload đưa vào vốn không có token. Tôi không trừ điểm vì kiểu `PopupPayload` mới là chỗ chặn token thật.
3. **Test cũ bị thay.** Test "đóng popup mà chưa cấp quyền" khẳng định đúng hành vi mà AC-R3-2 yêu cầu bỏ. Việc thay nó là thay đổi hành vi chính đáng, không phải né test (R6). Nhưng vòng 3 có làm mất một độ phủ khác: kiểm tra origin của `postMessage` không còn test nào kiểm được thật (C4, mục 1 bên dưới).

## Danh sách cần sửa
| # | Agent | File:dòng | Vấn đề | Yêu cầu sửa | Mức |
|---|---|---|---|---|---|
| 1 | coder | `todo-app/tests/todo-workspace.test.tsx:496-510` | Test không vào trạng thái chờ, nên tin bị guard `waitingRef` ở `modals.tsx:322` bỏ trước khi tới bước kiểm origin `:337`. Bỏ kiểm tra origin thì test vẫn pass | Bấm "Tiếp tục với Google" (đã `stubPopup()`) trước khi gửi tin từ origin lạ, rồi assert không refresh, dialog còn và nút "Mở lại cửa sổ cấp quyền Google" vẫn hiện | phải sửa |
| 2 | coder | `todo-app/tests/google-calendar-sync.test.ts:428-450` | Còn từ vòng 2: test assert bộ lọc truy vấn, tức chi tiết cài đặt | Bỏ test này, hoặc đổi thành kịch bản hành vi (dòng có `enabled=false` thì token mới không được lưu) | nên sửa |
| 3 | coder | `todo-app/tests/google-calendar-popup.test.ts:93` | `not.toMatch(/token/i)` trên payload vốn không có token nên không kiểm được gì | Bỏ assert, hoặc đổi tên test cho đúng nội dung (chỉ kiểm dòng "có thể đóng cửa sổ") | nên sửa |

## Kiểm lại danh sách vòng trước (từ vòng 2)
| # | Trạng thái | Ghi chú |
|---|---|---|
| 1 | Chưa sửa | `tests/google-calendar-sync.test.ts:428-450` không đổi. Mục này ở mức "nên sửa" và không nằm trong việc giao vòng 3. Vẫn trừ 1 điểm C4 như vòng 2 |

## Cần làm rõ
1. **Effect phụ thuộc `onConnected`, mà prop này là hàm inline** (`app/todo-workspace.tsx:710-713`, `modals.tsx:354`). Mỗi lần `TodoWorkspace` render lại, kênh BroadcastChannel bị đóng rồi mở lại. Nếu lần render đó rơi đúng vào khoảng giữa lúc popup phát và lúc tin được giao, tin sẽ mất (kênh mới không nhận tin phát trước khi nó được tạo). Khoảng này rất hẹp, và trong lúc chờ không thấy gì làm cha render lại (không có `setInterval` trong `todo-workspace.tsx`), nên tôi không trừ. Muốn chắc hơn thì giữ `onConnected` trong ref và chỉ tạo kênh một lần.
2. **"Mở lại" sau COOP mở thêm một popup mới.** Popup cũ đã tách nhóm nên `window.open` theo tên `google-calendar-oauth` không tìm thấy nó, và `popupRef` cũ không đóng được popup đó. Mỗi lần gọi `/connect` lại ghi đè cookie `gcal_oauth_state`. Nếu người dùng hoàn tất popup cũ trước, callback báo "Phiên xác thực Google không hợp lệ hoặc đã hết hạn." Lỗi này kết thúc trạng thái chờ, và kết quả của popup mới tới sau sẽ bị bỏ (`modals.tsx:322`), dù server có thể đã lưu kết nối. Người dùng vẫn gỡ được bằng cách bấm lại hoặc tải lại trang, nên không kẹt. SRS 15.1 chưa ghi trường hợp này. Bàn giao coder viết "mở lại/đưa popup lên" là chưa chính xác khi đã qua COOP.
3. **`todo-app/.env.local` có mtime sau `review-r2.md`.** Có thể người dùng đã tự sửa để chạy với Google thật. Tôi không đọc file này (R10). Agent tổng nên xác nhận không agent nào ghi vào nó.
4. **Các file SRS khác (`01`, `02`, `04`, `05`, `docs/srs/README.md`) cũng có mtime sau vòng 2** (11:26 đến 14:35, trước lượt vòng 3 lúc 16:27). Không có bàn giao nào của TASK-003 vòng 3 nhắc tới chúng, có thể là việc của task khác. Agent tổng nên xác nhận.
5. **Hành vi với Google thật** (BroadcastChannel đi qua COOP, `window.close()` có bị chặn không) mới chỉ được kiểm bằng mock. Người dùng cần thử lại trên trình duyệt thật.

File liên quan:
- /home/vylt/Documents/Agent-project/todo-app/lib/google-calendar-popup.ts
- /home/vylt/Documents/Agent-project/todo-app/app/google-calendar-modals.tsx
- /home/vylt/Documents/Agent-project/todo-app/app/todo-workspace.tsx
- /home/vylt/Documents/Agent-project/todo-app/tests/google-calendar-popup.test.ts
- /home/vylt/Documents/Agent-project/todo-app/tests/todo-workspace.test.tsx
- /home/vylt/Documents/Agent-project/todo-app/tests/google-calendar-sync.test.ts
- /home/vylt/Documents/Agent-project/todo-app/README.md
- /home/vylt/Documents/Agent-project/docs/srs/03-google-calendar.md
- /home/vylt/Documents/Agent-project/tasks/TASK-003/work/test-r3.md
