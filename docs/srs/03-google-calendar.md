# 03 SRS — Liên kết Google Calendar và nhắc nhở

| Trường | Giá trị |
|--------|---------|
| Feature | Liên kết Google Calendar và nhắc nhở theo từng Todo. |
| ID | SRS-GCAL |
| Date | 27/11/2026, múi giờ Asia/Saigon. |
| Status | Code xong trên nhánh `task/TASK-003`, chưa commit; chưa chạy với Google thật. |
| Version | 1.1 |
| Module | Cài đặt / Todo / Tích hợp Google Calendar. |
| Written by | Claude. Người đọc chính là BA và Tester. |

Nguồn đối chiếu là repo `todo-app/`, nhánh `task/TASK-003`, các thay đổi chưa commit trên commit gốc `f5c694e`. Code là nguồn đúng khi khác README hoặc hồ sơ `tasks/TASK-003/`. Phần Todo xem [02-todo.md](02-todo.md); phần tài khoản xem [01-tai-khoan.md](01-tai-khoan.md).

## 1. Business Context & Objectives — Bối cảnh và mục tiêu

Người dùng muốn thấy Todo có ngày giờ trên Google Calendar và nhận nhắc nhở từ Google. Tính năng đồng bộ một chiều từ app sang lịch `primary` của tài khoản Google đã cấp quyền.

| Thuật ngữ | Ý nghĩa |
|-----------|---------|
| Đã liên kết | Dòng `google_calendar_connections` của người dùng có `enabled = true` và `mode = 'oauth'`; dòng `demo` luôn là chưa liên kết. |
| Todo có lịch | Todo có `due_at` khác null và đọc được thành ngày giờ. |
| Lượt đồng bộ | Một lần chạy `syncTodosWithGoogleCalendar`, cho một Todo hoặc mọi Todo có lịch của người dùng. |
| Nhắc nhở | `todos.reminder_minutes`: null là tắt, 0 là đúng giờ, n > 0 là trước n phút. |
| Cần liên kết lại | Cờ `needs_reauth = true`, đặt khi Google báo quyền hết hạn hoặc bị thu hồi. |

## 2. Scope of Work — Phạm vi

**Trong phạm vi:** công tắc trong Cài đặt; cấp quyền OAuth qua popup; lưu và làm mới token phía server; tạo, cập nhật, xoá sự kiện theo Todo; nhắc nhở theo từng Todo; ngắt liên kết; lỗi, thử lại, mất quyền.

**Ngoài phạm vi:** đồng bộ từ Google về app; nhiều tài khoản Google hoặc nhiều lịch; đăng nhập app bằng Google; nhắc qua email; tự thử lại ở chế độ nền; xoá sự kiện khi ngắt liên kết.

## 3. Actors — Vai trò

| Vai trò | Trách nhiệm và giới hạn |
|---------|-------------------------|
| Người dùng đã đăng nhập | Bật, tắt liên kết và đồng bộ Todo của chính mình. |
| Người chưa đăng nhập | Bị chuyển về `/login` ở cả hai route của tính năng. |
| Quản trị viên triển khai | Cấu hình Google Cloud Console, biến môi trường, chạy migration. |

## 4. Preconditions — Điều kiện

* Google Cloud Console: bật Google Calendar API, cấu hình OAuth consent screen (chế độ thử nghiệm thì thêm tài khoản thử), tạo OAuth Client loại Web application.
* Authorized redirect URI khớp chính xác `<origin của app>/api/google-calendar/callback`, hoặc giá trị `GOOGLE_REDIRECT_URI` nếu có đặt.
* Biến môi trường phía server: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (bắt buộc); `GOOGLE_REDIRECT_URI` (tuỳ chọn).
* Đã chạy `20260104000000_todos_schedule_and_google_calendar.sql` và `20260107000000_todos_reminder_and_google_cleanup.sql`, theo thứ tự trong README.
* Dữ liệu thử: hai tài khoản app; một tài khoản Google thử; Todo có và không có ngày giờ, có nội dung, có lặp, có từng mức nhắc.

## 5. User Interface — Giao diện và luồng thao tác

| Vị trí | Thành phần | Hành vi |
|--------|------------|---------|
| Thanh bên | Nút "Cài đặt" | Có chấm xanh và dòng "Đã liên kết Google Calendar" khi đã liên kết. |
| Cài đặt | Công tắc "Liên kết Google Calendar" | Đang tắt: mở Cửa sổ liên kết. Đang bật: ngắt liên kết. Bị khoá khi đang xử lý. |
| Cài đặt | Trạng thái, nút "Đồng bộ ngay" | Nút chỉ hiện khi đã liên kết. |
| Cài đặt | "Các lịch đã đặt ngày giờ (n)" | Mỗi Todo có lịch kèm nhãn: có link → "Đã lên lịch"; có id, không link → "Đã đồng bộ"; còn lại → "Chờ đồng bộ". |
| Cửa sổ liên kết | Nút "Huỷ", "Tiếp tục với Google" | Nút Google chỉ hiện khi server có ID và SECRET; mở popup 520×660. |
| Cửa sổ liên kết | Khi đang chờ popup | Nút Google đổi nhãn thành "Mở lại cửa sổ cấp quyền Google" (bấm được, mở lại popup); hiện dòng "Đang chờ xác thực Google..." kèm hướng dẫn mở lại hoặc Huỷ; "Huỷ" đóng cửa sổ liên kết và thử đóng popup. |
| Popup | Trang kết quả | Gửi kết quả về cửa sổ chính rồi thử tự đóng; có dòng "Bạn có thể đóng cửa sổ này và quay lại Todo Note." và link "Quay lại Todo Note". |
| Form thêm Todo | Ô "Nhắc nhở (Google Calendar)" | 7 lựa chọn, mặc định "Tắt"; nhãn "Tự động đồng bộ Google Calendar" khi đã liên kết. |
| Chi tiết Todo | Ô nhắc, khối "Google Calendar" | Trạng thái đồng bộ; nút "Mở cài đặt liên kết", "Mở Google Calendar", "Đồng bộ ngay". |
| Danh sách Todo | Nhãn "Google Calendar" | Hiện khi Todo có `google_event_id`. |

## 6. Functional Requirements — Yêu cầu chức năng

| Mã | Yêu cầu |
|----|---------|
| FR-01 | Công tắc hiển thị trạng thái đọc từ DB khi tải trang `/`. |
| FR-02 | Bật công tắc khi chưa liên kết chỉ mở Cửa sổ liên kết; DB không đổi. |
| FR-03 | `GET /api/google-calendar/connect` tạo `state` mới mỗi lần, đặt cookie `gcal_oauth_state`, chuyển hướng tới Google. |
| FR-04 | Callback kiểm `state` với cookie trước khi xử lý `error` hay `code`. |
| FR-05 | Callback đổi `code` lấy token ở server; thiếu scope `calendar.events` hoặc refresh token thì thu hồi token vừa cấp và không lưu. |
| FR-06 | Callback upsert kết nối theo `user_id` với `enabled = true`, `needs_reauth = false` và email Google (null nếu không lấy được). |
| FR-07 | Lưu kết nối xong, callback đồng bộ mọi Todo có lịch; đồng bộ lỗi vẫn báo liên kết thành công kèm cảnh báo. |
| FR-08 | Cửa sổ liên kết không tự phát hiện người dùng đóng popup. Đóng popup khi chưa có kết quả thì Cửa sổ liên kết vẫn ở trạng thái chờ, không báo lỗi; người dùng bấm "Mở lại cửa sổ cấp quyền Google" hoặc "Huỷ". DB không đổi. |
| FR-19 | Kết quả từ trang popup về cửa sổ chính qua `postMessage` (khi còn `window.opener`) và `BroadcastChannel` `todo-note-google-calendar` (cùng origin). Cửa sổ chính chỉ xử lý kết quả đầu tiên khi đang chờ; kết quả trùng bị bỏ. |
| FR-09 | Thêm Todo có `due_at` khi đã liên kết thì tạo sự kiện. |
| FR-10 | Sửa tiêu đề Todo thì cập nhật sự kiện. |
| FR-11 | Lưu Chi tiết Todo còn `due_at` thì tạo hoặc cập nhật sự kiện; lỗi đồng bộ trả cảnh báo, Todo vẫn lưu. |
| FR-12 | Lưu Chi tiết Todo bỏ `due_at` thì xoá `google_event_id`, `google_event_link` khỏi Todo và xoá sự kiện nếu đang liên kết. |
| FR-13 | Xoá Todo có `google_event_id` thì xoá sự kiện nếu đang liên kết; lỗi Google không chặn việc xoá Todo. |
| FR-14 | Đánh dấu hoàn thành không gọi Google. |
| FR-15 | "Đồng bộ ngay" ở Cài đặt và ở Chi tiết Todo đều đồng bộ mọi Todo có lịch của người dùng. |
| FR-16 | Lưu `reminder_minutes` từ form thêm và Chi tiết; Chi tiết chỉ gửi trường này khi người dùng đổi lựa chọn. |
| FR-17 | Tắt công tắc thì xoá token, đặt `enabled = false`, `needs_reauth = false`, rồi thu hồi token ở Google. |
| FR-18 | Mất quyền thì kết nối về chưa liên kết, `needs_reauth = true`, Cài đặt hiện nhắc liên kết lại. |

## 7. Non-functional Requirements — Yêu cầu phi chức năng

| Nhóm | Yêu cầu |
|------|---------|
| Token | Chỉ server dùng token; trang `/` chỉ select `enabled`, `mode`, `google_email`, `needs_reauth`; trang popup không chứa token. |
| Secret | `GOOGLE_CLIENT_SECRET` chỉ đọc qua `process.env` phía server. |
| Log và lỗi | Log chỉ ghi `[google-calendar] <ngữ cảnh>: <loại lỗi> (HTTP <mã>)`; thông báo là chuỗi cố định, không chứa token, secret hay phản hồi của Google. |
| CSRF | `state` là UUID ngẫu nhiên; cookie `httpOnly`, `sameSite=lax`, sống 600 giây, `secure` khi https; so sánh hằng thời gian; callback xoá cookie ở mọi phản hồi trừ nhánh chưa đăng nhập. |
| Popup | `postMessage` chỉ tới cùng origin; cửa sổ chính bỏ qua tin `postMessage` khác origin; `BroadcastChannel` chỉ liên lạc trong cùng origin; email và thông báo được thoát HTML. Trang `accounts.google.com` gửi `cross-origin-opener-policy: same-origin` nên popup có thể mất `window.opener` và `popup.closed` không đáng tin; vì vậy app không đọc `popup.closed`. |
| Timeout | Mỗi lần gọi Google tối đa 10 giây. |
| Thử lại | Tối đa 3 lần gọi khi lỗi mạng, timeout, 429, 5xx, 403 có reason `rateLimitExceeded` hoặc `userRateLimitExceeded`; chờ 0,5 giây rồi 1 giây, hoặc theo `Retry-After` nếu lớn hơn (trần 5 giây). Đổi `code`, thu hồi token, lấy email chỉ gọi một lần. |
| Làm mới token | Khi thiếu access token hoặc còn ≤ 60 giây; Google trả 401 thì làm mới đúng một lần trong lượt rồi gọi lại. |

## 8. Activity Diagram — Luồng bật liên kết và đồng bộ một Todo

**Bật liên kết**

1. Người dùng bật công tắc; Cửa sổ liên kết mở. Server thiếu ID hoặc SECRET thì dừng ở hộp báo chưa cấu hình.
2. Bấm "Tiếp tục với Google"; popup mở `/connect`; server đặt cookie `state` và chuyển tới Google.
3. Người dùng từ chối thì popup báo lỗi, không lưu gì. Người dùng đóng popup mà chưa có kết quả thì Cửa sổ liên kết vẫn chờ; bấm "Mở lại cửa sổ cấp quyền Google" hoặc "Huỷ".
4. Người dùng đồng ý; Google gọi `/callback`; server kiểm `state`, đổi `code` lấy token, kiểm scope và refresh token.
5. Server upsert kết nối, đồng bộ mọi Todo có lịch, trả trang popup.
6. Popup gửi kết quả về cửa sổ chính qua `postMessage` hoặc `BroadcastChannel`, rồi thử tự đóng (có thể bị chặn; trang nhắc người dùng tự đóng). Cửa sổ chính xử lý một lần; trang làm mới, công tắc bật.

**Đồng bộ một Todo**

1. Chưa liên kết hoặc Todo không có lịch thì dừng, không gọi Google.
2. Token còn ≤ 60 giây thì làm mới; `invalid_grant` thì về chưa liên kết và dừng.
3. Todo có `google_event_id` thì PATCH sự kiện đó; Google trả 404/410 thì sang bước 4.
4. POST sự kiện với id suy ra từ Todo; Google trả 409 thì PATCH theo id suy ra.
5. Id hoặc link sự kiện khác giá trị đang lưu thì ghi vào Todo.

## 9. Business Rules — Quy tắc nghiệp vụ

| Mã | Quy tắc |
|----|---------|
| BR-01 | Mỗi người dùng có tối đa một dòng kết nối (khoá chính `user_id`). |
| BR-02 | Chưa liên kết thì không gửi request nào tới Google. |
| BR-03 | Sự kiện bắt đầu tại `due_at`, dài 60 phút, gửi `dateTime` ISO với `timeZone = "UTC"`. |
| BR-04 | Tiêu đề sự kiện bằng đúng tiêu đề Todo, không thêm tiền tố, kể cả khi Todo đã xong. |
| BR-05 | Mô tả là nội dung Todo dạng văn bản thuần, cắt ở 8000 ký tự; không có nội dung thì gửi chuỗi rỗng. |
| BR-06 | Todo có quy tắc lặp đang bật thì sự kiện có `recurrence` tương ứng. |
| BR-07 | Id sự kiện là UUID của Todo bỏ dấu `-`, chữ thường; id Todo không phải UUID thì Google tự sinh id. |
| BR-08 | Đồng bộ chỉ ghi `google_event_id` và `google_event_link` vào Todo. |
| BR-09 | Lựa chọn nhắc nhở: Tắt = null, Đúng giờ = 0, Trước 5 phút = 5, Trước 10 phút = 10, Trước 30 phút = 30, Trước 1 giờ = 60, Trước 1 ngày = 1440. |
| BR-10 | Form chỉ nhận đúng các giá trị ở BR-09 sau khi bỏ khoảng trắng hai đầu; giá trị khác bị từ chối, không ghi gì. |
| BR-11 | Gửi Google luôn `useDefault = false`; số nguyên 0..40320 thành một nhắc `popup`; giá trị khác thành danh sách rỗng, Todo không bị sửa. |
| BR-12 | Ngắt liên kết giữ nguyên sự kiện trên Google và không sửa Todo; `google_event_id` vẫn còn. |
| BR-13 | Ngắt liên kết ghi DB trước; ghi DB lỗi thì không thu hồi token; thu hồi lỗi vẫn coi là ngắt thành công. |
| BR-14 | Liên kết lại thì Todo còn `google_event_id` được PATCH theo id cũ. |
| BR-15 | `invalid_grant` hoặc không có refresh token thì xoá token, `enabled = false`, `needs_reauth = true`. |
| BR-16 | Lỗi tạm thời khi làm mới token (mạng, 5xx, thiếu cấu hình) không ngắt liên kết. |
| BR-17 | Token mới chỉ ghi vào dòng còn `enabled = true`; dòng đã tắt thì dừng lượt với lỗi `disconnected`, không đặt `needs_reauth`. |
| BR-18 | Lỗi `rejected`, `conflict`, `not_found`, `invalid_response` chỉ bỏ qua Todo đó; lỗi khác dừng cả lượt. |

## 10. Acceptance Criteria — Tiêu chí chấp nhận

| Mã | Given — Điều kiện | When — Thao tác | Then — Kết quả mong đợi |
|----|-------------------|-----------------|-------------------------|
| AC-01 | Tài khoản chưa liên kết. | Mở Cài đặt, tải lại trang. | Công tắc tắt, "Trạng thái: Chưa liên kết". |
| AC-02 | Server đủ cấu hình. | Bật công tắc, cấp đủ quyền. | Công tắc bật, hiện email, Todo có lịch thành sự kiện. |
| AC-03 | Đang ở Cửa sổ liên kết. | Từ chối quyền. | Có thông báo lỗi, không có kết nối bật, công tắc tắt. |
| AC-09 | Đang chờ popup. | Đóng popup khi chưa có kết quả. | Không có thông báo lỗi; Cửa sổ liên kết còn chờ, có "Mở lại cửa sổ cấp quyền Google" và "Huỷ"; không có kết nối bật. |
| AC-10 | Đang chờ popup; kết quả tới qua cả `postMessage` và `BroadcastChannel`. | Cửa sổ chính nhận kết quả. | Làm mới và thông báo đúng một lần. |
| AC-04 | Đã liên kết, có Todo có lịch. | Đồng bộ nhiều lần. | Mỗi Todo đúng một sự kiện, nội dung theo BR-03..06. |
| AC-05 | Hai Todo có nhắc khác nhau. | Đồng bộ. | Mỗi sự kiện có đúng nhắc của Todo mình; Todo "Tắt" không có nhắc. |
| AC-06 | Đã liên kết, có sự kiện. | Tắt công tắc, rồi sửa và xoá Todo. | Token bị xoá, sự kiện còn nguyên, không có request tới Google. |
| AC-07 | Refresh token bị thu hồi. | Đồng bộ. | Kết nối về chưa liên kết, Cài đặt hiện nhắc liên kết lại, Todo không đổi. |
| AC-08 | Google lỗi 429/5xx/timeout kéo dài. | Lưu Chi tiết Todo có lịch. | Todo vẫn lưu; sau 3 lần gọi có cảnh báo theo 13.4. |

## 11. Messages — Câu chữ hiển thị

Nguyên văn trong code; `{...}` là giá trị thay vào. Thông báo theo loại lỗi Google ở mục 13.4.

| Nguyên văn | Khi hiển thị |
|------------|--------------|
| Trạng thái: Chưa liên kết / Đã liên kết: {email} | Cài đặt; không có email thì chỉ "Đã liên kết". |
| Đã tắt liên kết Google Calendar. / Không thể ngắt liên kết Google Calendar. | Ngắt liên kết thành công / ghi DB lỗi. |
| Đã đồng bộ {n} lịch có ngày giờ lên Google Calendar. / Đã đồng bộ {n} lịch với Google Calendar. | "Đồng bộ ngay" thành công, ở Cài đặt / ở Chi tiết. |
| Chỉ có tác dụng khi task có ngày giờ hẹn và đã liên kết Google Calendar. Mặc định: Tắt. | Gợi ý dưới ô nhắc ở form thêm. |
| Quyền truy cập Google Calendar đã hết hạn hoặc bị thu hồi. Hãy bật lại công tắc để liên kết lại. | Cài đặt, khi `needs_reauth = true` và chưa liên kết. |
| Chưa cấu hình biến môi trường Google OAuth | Cửa sổ liên kết khi thiếu ID hoặc SECRET; kèm đoạn nêu tên hai biến và Redirect URI `/api/google-calendar/callback`. |
| Trình duyệt đang chặn cửa sổ bật lên. Vui lòng cho phép mở cửa sổ bật lên rồi thử lại. | Popup bị chặn. |
| Đang chờ xác thực Google... Nếu không thấy cửa sổ cấp quyền, bấm "Mở lại cửa sổ cấp quyền Google" hoặc Huỷ. | Cửa sổ liên kết, khi đang chờ popup. |
| Bạn có thể đóng cửa sổ này và quay lại Todo Note. | Trang popup, mọi kết quả. |
| Liên kết thành công ({email})! Đã đồng bộ {n} lịch lên Google Calendar. {cảnh báo} / Liên kết Google Calendar thất bại. | Cài đặt sau khi popup báo thành công / popup báo lỗi không kèm nội dung. |
| Liên kết Google Calendar thành công / Đã liên kết ({email}) và đồng bộ {n} lịch có ngày giờ. {cảnh báo} | Tiêu đề / thân trang popup khi thành công; khi lỗi tiêu đề là "Không thể liên kết Google Calendar". |
| Server chưa cấu hình Google OAuth (thiếu GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET). Hãy liên hệ quản trị viên. / Server chưa cấu hình Google OAuth. | Thiếu cấu hình, ở `/connect` / ở `/callback`. |
| Phiên xác thực Google không hợp lệ hoặc đã hết hạn. | Callback: `state` sai, thiếu, hết hạn, hoặc thiếu `code`. |
| Bạn đã từ chối hoặc huỷ cấp quyền Google Calendar. / Google không cấp được quyền truy cập Google Calendar. | Callback nhận `error=access_denied` / `error` khác. |
| Bạn chưa cấp quyền truy cập Google Calendar nên chưa thể liên kết. / Google không cấp quyền truy cập lâu dài. Vui lòng thử liên kết lại. | Bỏ chọn quyền Calendar / không có refresh token. |
| Không thể lưu kết nối Google Calendar. / Không thể hoàn tất liên kết Google Calendar. Vui lòng thử lại. | Upsert kết nối lỗi / bước khác của callback ném lỗi. |
| Chưa đồng bộ hết lịch: {lỗi} | Kèm liên kết thành công khi lượt đồng bộ đầu lỗi; không có lỗi cụ thể thì {lỗi} là "vui lòng bấm Đồng bộ ngay." |
| Không thể tải các lịch cần đồng bộ. / Đã đồng bộ nhưng chưa lưu được liên kết sự kiện. | Đọc danh sách Todo lỗi / ghi `google_event_id` vào Todo lỗi. |
| Không thể đồng bộ lên Google Calendar. Vui lòng thử lại. / Không thể đồng bộ Google Calendar. | Lỗi không thuộc 13.4, khi lưu Todo / khi bấm "Đồng bộ ngay". |
| Bạn cần đăng nhập để thay đổi cài đặt. / Bạn cần đăng nhập để đồng bộ. | Hết phiên khi ngắt liên kết / khi đồng bộ. |
| Cài đặt nhắc nhở không hợp lệ. | Giá trị nhắc ngoài BR-09. |
| Giá trị hiện tại ({n} phút) | Ô nhắc ở Chi tiết, khi giá trị đang lưu ngoài danh sách. |
| Chưa liên kết với Google Calendar. / Đặt ngày giờ hẹn và lưu để đồng bộ lên Google Calendar. / Đã đồng bộ sự kiện lên Google Calendar. / Chưa đồng bộ sự kiện này. | Khối Google Calendar ở Chi tiết: chưa liên kết / Todo chưa có lịch / có `google_event_id` / chưa có. |
| Đã lưu chi tiết và đồng bộ lên Google Calendar. / Đã lưu thay đổi chi tiết task. | Lưu Chi tiết thành công, có lịch và đã liên kết / trường hợp khác; có cảnh báo thì cảnh báo hiện màu đỏ bên dưới. |

## 12. Permission Matrix — Ma trận quyền

| Hành động | Người dùng đã đăng nhập (dữ liệu của mình) | Người dùng đăng nhập khác | Người chưa đăng nhập |
|-----------|-------------------------------------------|---------------------------|----------------------|
| Xem trạng thái liên kết | Có | Không (RLS) | Không |
| Bật, tắt liên kết, đồng bộ ngay | Có | Không | Không |
| Tạo, sửa, xoá sự kiện qua Todo | Có, chỉ Todo của mình | Không | Không |
| Đọc cột token qua REST Supabase | Có (xem mục 15) | Không (RLS) | Không |

## 13. API cho Tester

### 13.1. Route và Server Action

| Tên | Loại | Kết quả |
|-----|------|---------|
| `GET /api/google-calendar/connect` | Route | Chuyển hướng tới Google kèm cookie; chưa đăng nhập về `/login`; thiếu cấu hình trả HTML 400. |
| `GET /api/google-calendar/callback?code&state&error` | Route | HTML 200 khi thành công, 400 khi lỗi; chưa đăng nhập về `/login`. |
| `disconnectGoogleCalendar()` | Server Action | `{ ok: true }` hoặc `{ ok: false, error }`. |
| `syncGoogleCalendarNow()` | Server Action | `{ ok: true, syncedCount, mode }` hoặc `{ ok: false, error }`. |
| `addTodo`, `updateTodoTitle`, `updateTodoDetails`, `deleteTodo` | Server Action | Gọi đồng bộ theo FR-09..13; chỉ `updateTodoDetails` trả `{ ok: true, warning }`. |

Tin nhắn popup gửi về cửa sổ chính, qua `postMessage` hoặc `BroadcastChannel` `todo-note-google-calendar`: `{ type: "google-calendar-connected" | "google-calendar-error", email, syncedCount, error, warning }`.

### 13.2. Endpoint Google được gọi

| Mục đích | Method và endpoint | Thử lại |
|----------|--------------------|---------|
| Cấp quyền (trình duyệt) | `GET accounts.google.com/o/oauth2/v2/auth`; scope `calendar.events` và `userinfo.email`, `access_type=offline`, `prompt=consent` | Không áp dụng |
| Đổi `code` | `POST oauth2.googleapis.com/token`, `grant_type=authorization_code` | Không |
| Làm mới token | `POST oauth2.googleapis.com/token`, `grant_type=refresh_token` | Có |
| Thu hồi token | `POST oauth2.googleapis.com/revoke` | Không |
| Lấy email | `GET www.googleapis.com/oauth2/v2/userinfo` | Không; lỗi thì email null |
| Sự kiện | `POST`, `PATCH`, `DELETE` tới `www.googleapis.com/calendar/v3/calendars/primary/events[/{id}]` | Có; DELETE gặp 404/410 coi là thành công |

### 13.3. Dữ liệu

| Bảng | Cột liên quan |
|------|---------------|
| `google_calendar_connections` | `user_id` (khoá chính, xoá theo `auth.users`), `enabled`, `mode` (`oauth`/`demo`), `google_email`, `access_token`, `refresh_token`, `expires_at`, `needs_reauth`, `updated_at`. RLS select/insert/update/delete theo `user_id = auth.uid()`. |
| `todos` | Đọc `title`, `content`, `due_at`, `repeat_rule`, `reminder_minutes`; ghi `google_event_id`, `google_event_link`, `reminder_minutes`. |

Migration `20260107000000` đặt mọi dòng `mode = 'demo'` về chưa liên kết và xoá `google_event_id` bắt đầu bằng `demo-`.

### 13.4. Loại lỗi Google

| Loại | Khi nào | Thông báo | Trong lượt đồng bộ |
|------|---------|-----------|--------------------|
| `invalid_grant` | Token endpoint trả `error=invalid_grant`, hoặc không có refresh token | Quyền truy cập Google Calendar đã hết hạn hoặc bị thu hồi. Vui lòng liên kết lại. | Dừng, về chưa liên kết |
| `unauthorized` | 401 sau khi đã làm mới một lần | Google từ chối phiên truy cập hiện tại. Vui lòng thử lại. | Dừng |
| `not_found` | 404/410 khi PATCH theo id suy ra sau 409 | Không tìm thấy sự kiện trên Google Calendar. | Bỏ qua Todo |
| `conflict` | 409 khi POST không có id suy ra | Sự kiện đã tồn tại trên Google Calendar. | Bỏ qua Todo |
| `rate_limited` | 429 hoặc 403 vượt hạn mức, sau 3 lần gọi | Google Calendar đang giới hạn số lượng yêu cầu. Vui lòng thử lại sau ít phút. | Dừng |
| `unavailable` | 5xx sau 3 lần gọi | Google Calendar tạm thời không khả dụng. Vui lòng thử lại sau. | Dừng |
| `network` | Lỗi mạng sau 3 lần gọi | Không kết nối được tới Google. Vui lòng kiểm tra mạng và thử lại. | Dừng |
| `timeout` | Quá 10 giây, sau 3 lần gọi | Google phản hồi quá chậm. Vui lòng thử lại sau. | Dừng |
| `rejected` | 4xx khác; lỗi token khác `invalid_grant` | Google Calendar từ chối yêu cầu đồng bộ. | Bỏ qua Todo |
| `invalid_response` | Phản hồi thiếu `access_token` hoặc `id` | Google trả về dữ liệu không hợp lệ. | Bỏ qua Todo |
| `not_configured` | Thiếu ID hoặc SECRET lúc làm mới token | Server chưa cấu hình Google OAuth. | Dừng, giữ liên kết |
| `disconnected` | Kết nối bị tắt trong lúc làm mới token | Kết nối Google Calendar đã được ngắt. Đồng bộ đã dừng. | Dừng |

## 14. Test Cases — Ca kiểm thử

Chưa ca nào chạy với Google thật.

| Mã | Mục đích | Tiền điều kiện và dữ liệu | Các bước | Kết quả mong đợi | Ưu tiên |
|----|----------|---------------------------|----------|------------------|---------|
| TC-01 | Trạng thái mặc định | Tài khoản mới | Mở Cài đặt | Công tắc tắt, "Trạng thái: Chưa liên kết", không có "Đồng bộ ngay" | Cao |
| TC-02 | Thiếu cấu hình | Không đặt `GOOGLE_CLIENT_ID` | Bật công tắc | Hộp báo chưa cấu hình, không có nút Google, công tắc tắt | TB |
| TC-03 | Đóng popup | Popup đang mở | Đóng popup | Không có thông báo lỗi; còn "Mở lại cửa sổ cấp quyền Google" và "Huỷ"; không có kết nối bật | Cao |
| TC-29 | Mở lại popup | Đang chờ | Bấm "Mở lại cửa sổ cấp quyền Google" | Popup mở lại; cấp quyền xong thì công tắc bật | Cao |
| TC-30 | Kết quả về một lần | Đang chờ | Gửi kết quả qua cả `postMessage` và `BroadcastChannel` | Làm mới một lần, một thông báo | TB |
| TC-04 | Từ chối quyền | Popup ở màn Google | Bấm từ chối | "Bạn đã từ chối hoặc huỷ cấp quyền Google Calendar.", công tắc tắt | Cao |
| TC-05 | Bỏ chọn quyền Calendar | Popup ở màn Google | Bỏ chọn quyền Calendar, đồng ý | Báo chưa cấp quyền, token bị thu hồi, không lưu | Cao |
| TC-06 | Liên kết thành công | 2 Todo có lịch, 1 Todo không có | Cấp đủ quyền, rồi tải lại trang | Công tắc vẫn bật, hiện email, "Đã đồng bộ 2 lịch", 2 sự kiện trên Google | Cao |
| TC-07 | Không tạo liên kết trùng | Đã liên kết | Liên kết lại lần nữa | Bảng chỉ có một dòng của người dùng | TB |
| TC-08 | `state` không hợp lệ | Có cookie `state` | Gọi callback với `state` khác, thiếu, hoặc sau 10 phút | "Phiên xác thực Google không hợp lệ hoặc đã hết hạn.", không lưu | Cao |
| TC-09 | Thêm Todo có lịch | Đã liên kết | Thêm Todo có ngày giờ và nội dung | Một sự kiện đúng tiêu đề, mô tả văn bản thuần, bắt đầu đúng giờ, dài 1 giờ | Cao |
| TC-10 | Sửa tiêu đề | Todo đã đồng bộ | Sửa tiêu đề | Sự kiện đổi tiêu đề, không có sự kiện mới | Cao |
| TC-11 | Bỏ ngày giờ | Todo đã đồng bộ | Xoá ngày giờ ở Chi tiết, Lưu | Sự kiện bị xoá, nhãn "Google Calendar" biến mất | Cao |
| TC-12 | Xoá Todo | Todo đã đồng bộ | Xoá Todo | Sự kiện bị xoá | Cao |
| TC-13 | Xoá Todo khi Google lỗi | Chặn mạng tới Google | Xoá Todo | Todo vẫn bị xoá, không báo lỗi | TB |
| TC-14 | Đánh dấu hoàn thành | Todo đã đồng bộ | Đánh dấu xong | Sự kiện không đổi, tiêu đề không có tiền tố | TB |
| TC-15 | Đồng bộ lặp không trùng | Todo đã đồng bộ | Bấm "Đồng bộ ngay" 3 lần | Vẫn một sự kiện | Cao |
| TC-16 | Sự kiện bị xoá trên Google | Todo đã đồng bộ | Xoá sự kiện trên Google, bấm "Đồng bộ ngay" | Sự kiện được tạo lại, Todo cập nhật id và link | TB |
| TC-17 | Từng mức nhắc | 6 Todo, mỗi Todo một mức khác "Tắt" | Đồng bộ | Mỗi sự kiện có một nhắc popup đúng số phút | Cao |
| TC-18 | Nhắc tắt | Todo nhắc "Tắt" | Đồng bộ | Sự kiện không có nhắc nào | Cao |
| TC-19 | Giá trị nhắc lạ trong DB | Đã liên kết; Todo có lịch, `reminder_minutes = 50000` | Mở Chi tiết, Lưu không đổi nhắc | Ô nhắc hiện "Giá trị hiện tại (50000 phút)"; DB giữ nguyên; sự kiện không có nhắc | TB |
| TC-20 | Nhắc không hợp lệ từ form | `reminder_minutes = "7"` | Gọi action thêm Todo | "Cài đặt nhắc nhở không hợp lệ.", không ghi gì | TB |
| TC-21 | Ngắt liên kết | Đã liên kết, có sự kiện | Tắt công tắc | "Đã tắt liên kết Google Calendar.", token null, sự kiện còn, Todo không đổi | Cao |
| TC-22 | Không gọi Google sau khi ngắt | Đã ngắt | Thêm, sửa, xoá Todo có lịch | Không có request tới Google | Cao |
| TC-23 | Token hết hạn | `expires_at` đã qua | Bấm "Đồng bộ ngay" | Token mới được lưu, đồng bộ thành công | Cao |
| TC-24 | Quyền bị thu hồi | Gỡ quyền của app trong tài khoản Google | Bấm "Đồng bộ ngay" | Báo cần liên kết lại, công tắc tắt, hiện nhắc liên kết lại | Cao |
| TC-25 | Google lỗi kéo dài | Mock 503 hoặc 429 liên tục | Lưu Chi tiết Todo có lịch | Todo vẫn lưu, cảnh báo đỏ theo 13.4, đúng 3 lần gọi | Cao |
| TC-26 | Một sự kiện bị từ chối | 3 Todo, mock 400 cho 1 Todo | Bấm "Đồng bộ ngay" | 2 Todo đồng bộ, có thông báo lỗi, Todo lỗi hiện "Chờ đồng bộ" | TB |
| TC-27 | Không lộ token | Đã liên kết | Xem HTML trang `/`, trang popup, payload Server Action | Không có token hay client secret | Cao |
| TC-28 | Cô lập người dùng | Hai tài khoản A, B | B truy vấn `google_calendar_connections` | Không thấy dòng của A | Cao |

## 15. Giới hạn đã biết và Câu hỏi mở

### 15.1. Giới hạn

* Chưa ai chạy tính năng với Google hay Supabase thật, chưa mở trong trình duyệt; bằng chứng chỉ là test mock trong `tests/google-calendar*.test.ts` và `tests/reminders.test.ts`.
* Token Google lưu dạng văn bản thuần; RLS cho chủ tài khoản select mọi cột của dòng mình, gồm cả token.
* Quy tắc lặp gửi theo `timeZone = "UTC"`; lặp theo thứ trong tuần có thể lệch ngày khi giờ hẹn gần nửa đêm UTC.
* Tiêu đề sự kiện không còn tiền tố "[Đã xong]"; hồ sơ TASK-003 ghi người dùng từng chọn giữ hành vi cũ ngày 26/11/2026.
* `addTodo`, `updateTodoTitle`, `deleteTodo` bỏ qua kết quả đồng bộ: lỗi thì người dùng không thấy cảnh báo.
* Bỏ ngày giờ xoá id khỏi Todo trước khi xoá sự kiện; xoá lỗi hoặc đang chưa liên kết thì sự kiện còn trên Google mà app mất id.
* Sau khi ngắt, Cài đặt vẫn hiện "Đã lên lịch" hoặc "Đã đồng bộ" cho Todo còn `google_event_id`.
* Callback khi chưa đăng nhập chuyển về `/login` ngay trong popup và không xoá cookie `state`.
* Lỗi DB khi ghi token mới sau làm mới bị bỏ qua; lần sau app làm mới lại.
* Trình duyệt không có `BroadcastChannel` mà popup mất `window.opener` (COOP của Google) thì kết quả không về cửa sổ chính; chỉ còn nút mở lại và Huỷ.
* Huỷ Cửa sổ liên kết rồi mà popup vẫn hoàn tất thì kết quả bị bỏ; server vẫn lưu kết nối, công tắc chỉ phản ánh sau lần tải lại trang.
* Chưa kiểm `BroadcastChannel` và `window.close()` khi popup đi qua COOP của Google thật, trên các trình duyệt.
* Không agent nào đọc được `todo-app/.env.example`, nên chưa xác nhận file có ba tên biến Google.

### 15.2. Câu hỏi mở

1. **Token trong DB:** có thu hồi quyền select các cột token, hoặc mã hoá token? — Người chốt: BA và dev — Hạn chốt: [TBD].
2. **Cảnh báo đồng bộ:** có cần cảnh báo khi đồng bộ lỗi lúc thêm Todo, sửa tiêu đề, xoá Todo? — Người chốt: BA — Hạn chốt: [TBD].
3. **Múi giờ lặp:** có gửi múi giờ của người dùng thay UTC? — Người chốt: BA và dev — Hạn chốt: [TBD].
4. **Tiền tố "[Đã xong]":** giữ cách hiện tại hay khôi phục? — Người chốt: BA — Hạn chốt: [TBD].
5. **Sự kiện mồ côi:** có chấp nhận sự kiện còn trên Google sau khi bỏ ngày giờ? — Người chốt: BA — Hạn chốt: [TBD].
6. **`.env.example`:** ai xác nhận file có `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`? — Người chốt: chủ repo — Hạn chốt: [TBD].

## 16. Change Log — Lịch sử thay đổi

| Phiên bản | Ngày | Người cập nhật | Nội dung |
|-----------|------|----------------|----------|
| 1.0 | 27/11/2026, Asia/Saigon. | Claude. | Đặc tả SRS-GCAL theo code nhánh `task/TASK-003`: 18 FR, 18 BR, 8 AC, 28 TC. |
| 1.1 | 27/11/2026, Asia/Saigon. | doc-editor. | Luồng popup theo COOP của Google: kết quả qua `postMessage` hoặc `BroadcastChannel`, xử lý một lần; bỏ phát hiện đóng popup; thêm nút mở lại; thêm FR-19, AC-09, AC-10, TC-29, TC-30 và giới hạn mục 15.1. |
