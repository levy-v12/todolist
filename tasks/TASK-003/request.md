# Yêu cầu: Thêm tính năng liên kết với Google Calendar cho app Todo

**Mã task:** TASK-003 · **Trạng thái:** ĐẠT ngày 2026-11-27, xem `report.md`. Phạm vi được bổ sung trong lúc làm, xem mục 9.

## 1. Mục tiêu

Thêm tính năng liên kết Google Calendar vào ứng dụng Todo.

Người dùng có thể bật/tắt tính năng liên kết Google Calendar trong phần **Cài đặt**.

Khi liên kết thành công:

- Các Todo task được tạo từ Todo List sẽ được đồng bộ và hiển thị trên Google Calendar của người dùng.
- Thông tin thời gian và nội dung sự kiện trên Google Calendar phải tương ứng với Todo task.
- Thông báo của sự kiện trên Google Calendar phải tuân theo cài đặt thông báo của từng Todo task, trong phạm vi Google Calendar API hỗ trợ.
- Khi người dùng bật toggle liên kết, ứng dụng hiển thị popup/luồng cấp quyền kết nối với Google.
- Khi người dùng tắt toggle, ứng dụng ngắt liên kết và dừng đồng bộ với Google Calendar.

## 2. Loại việc

- Tính năng mới.
- Viết test.
- Sửa tài liệu liên quan.

## 3. Phạm vi được sửa

- `todo-app/` (mọi file, trừ các file nêu tại mục **Không được làm**).

## 4. Không được làm

- Không đọc, không tạo, không sửa `todo-app/.env.local` hay bất kỳ file `.env*` nào, trừ `todo-app/.env.example`.
- Không hardcode URL hoặc key của Supabase trong code, test, tài liệu.
- Không sử dụng key `service_role`.
- Không gọi tới project Supabase thật khi build, test hoặc lint. Test phải sử dụng mock.
- Không gọi Supabase từ trình duyệt: không tạo browser client, không import client Supabase trong file có `"use client"`.
- Không sử dụng `@supabase/auth-helpers-nextjs`.
- Không sửa, xóa hoặc đánh dấu hoàn thành Todo task.
- Không triển khai đăng nhập ứng dụng bằng OAuth hoặc magic link. (Điều cấm "không làm chức năng quên mật khẩu" đã được người dùng gỡ ngày 2026-11-27, xem mục 9.)
- Không deploy, không tạo project Vercel hoặc Supabase.
- Không thêm thư viện ngoài danh sách ở mục **Tùy chọn**.
- Không để lộ access token, refresh token, client secret hoặc thông tin xác thực Google trong log, thông báo lỗi hay dữ liệu trả về cho trình duyệt.
- Không tự ý thay đổi dữ liệu Todo hiện có ngoài các thao tác cần thiết để đồng bộ lịch.

**Lưu ý:** OAuth trong phạm vi task này chỉ được sử dụng để người dùng cấp quyền cho ứng dụng truy cập Google Calendar. Đây không phải chức năng đăng nhập ứng dụng bằng Google.

## 5. Yêu cầu chức năng

### 5.1. Cài đặt liên kết Google Calendar

- Bổ sung một mục **Liên kết Google Calendar** trong màn hình Cài đặt.
- Mục này có toggle bật/tắt.
- Trạng thái toggle phải phản ánh đúng trạng thái liên kết thực tế, không chỉ phản ánh trạng thái hiển thị tạm thời ở giao diện.

### 5.2. Bật liên kết

Khi người dùng bật toggle:

1. Ứng dụng khởi tạo luồng liên kết Google Calendar.
2. Hiển thị popup hoặc chuyển người dùng tới trang cấp quyền của Google.
3. Người dùng có thể chấp thuận hoặc từ chối quyền truy cập.
4. Sau khi Google xác nhận cấp quyền thành công, ứng dụng lưu thông tin xác thực an toàn ở phía server.
5. Ứng dụng cập nhật trạng thái liên kết thành công trên giao diện.
6. Ứng dụng thực hiện đồng bộ các Todo task phù hợp theo quy tắc đồng bộ.

Nếu người dùng đóng popup, hủy thao tác hoặc từ chối cấp quyền:

- Không đánh dấu tài khoản đã liên kết.
- Toggle trở về trạng thái tắt.
- Hiển thị thông báo phù hợp, không làm gián đoạn việc sử dụng Todo.

### 5.3. Đồng bộ Todo sang Google Calendar

- Todo task có thông tin thời gian phù hợp được tạo thành sự kiện trên Google Calendar.
- Dữ liệu sự kiện cần được ánh xạ từ Todo task, tối thiểu gồm:
  - Tiêu đề.
  - Mô tả (nếu có).
  - Ngày và giờ bắt đầu/kết thúc theo dữ liệu Todo.
  - Cài đặt nhắc nhở/thông báo tương ứng, nếu được Google Calendar API hỗ trợ.
- Không tạo nhiều sự kiện trùng lặp cho cùng một Todo task trong quá trình đồng bộ lại.
- Ứng dụng phải có cách liên kết định danh Todo task với sự kiện Google Calendar tương ứng để nhận diện sự kiện đã đồng bộ.
- Việc đồng bộ không được làm thay đổi trạng thái hoàn thành, nội dung hoặc dữ liệu gốc của Todo task.
- Không tự ý tạo sự kiện cho Todo không có đủ thông tin thời gian để xác định lịch, trừ khi sản phẩm đã có quy tắc xử lý rõ ràng.

### 5.4. Cài đặt thông báo

- Thông báo của sự kiện trên Google Calendar cần được thiết lập theo cài đặt của từng Todo task.
- Nếu Todo task không bật nhắc nhở thì không tự ý thêm nhắc nhở mặc định, trừ khi có quy tắc sản phẩm được xác nhận.
- Nếu cài đặt nhắc nhở không thể ánh xạ chính xác sang Google Calendar, ứng dụng cần xử lý an toàn và không làm sai dữ liệu Todo gốc.

### 5.5. Tắt liên kết

Khi người dùng tắt toggle:

- Ứng dụng ngừng đồng bộ Todo task với Google Calendar.
- Ứng dụng ngắt liên kết Google Calendar và xóa/thu hồi thông tin xác thực đã lưu theo quy trình bảo mật.
- Giao diện chuyển toggle về trạng thái tắt và cập nhật trạng thái liên kết.
- Không tiếp tục tạo hoặc cập nhật sự kiện trên Google Calendar sau khi ngắt liên kết.
- Không sửa, xóa hoặc đánh dấu hoàn thành Todo task.

**Lưu ý cần xác nhận:** Khi ngắt liên kết, các sự kiện đã được tạo trước đó trên Google Calendar sẽ được giữ nguyên hay bị xóa? Mặc định an toàn của task này là giữ nguyên sự kiện đã tạo; chỉ dừng đồng bộ, không tự ý xóa dữ liệu trên lịch cá nhân.

### 5.6. Xử lý lỗi và trạng thái kết nối

- Nếu Google cấp quyền thất bại, hiển thị thông báo lỗi dễ hiểu.
- Nếu access token hết hạn, ứng dụng xử lý làm mới token ở phía server nếu có refresh token hợp lệ.
- Nếu refresh token không còn hợp lệ hoặc quyền truy cập bị thu hồi, ứng dụng chuyển trạng thái kết nối về không liên kết và thông báo cho người dùng.
- Nếu Google Calendar API tạm thời lỗi hoặc quá giới hạn request, ứng dụng không làm mất dữ liệu Todo; cần có cơ chế thử lại phù hợp.
- Không hiển thị token hoặc thông tin nhạy cảm trong nội dung lỗi.

## 6. Tiêu chí nghiệm thu

### AC-01: Hiển thị cài đặt

- [ ] Màn hình Cài đặt hiển thị mục **Liên kết Google Calendar**.
- [ ] Toggle hiển thị đúng trạng thái liên kết hiện tại.
- [ ] Khi chưa liên kết, toggle ở trạng thái tắt.
- [ ] Khi đã liên kết thành công, toggle ở trạng thái bật.
- [ ] Tải lại trang không làm sai lệch trạng thái liên kết đã lưu.

### AC-02: Bật toggle và cấp quyền Google

- [ ] Khi bật toggle, ứng dụng khởi chạy popup/luồng cấp quyền Google Calendar.
- [ ] Luồng cấp quyền yêu cầu đúng các quyền tối thiểu cần thiết cho chức năng.
- [ ] Khi người dùng cấp quyền thành công, ứng dụng lưu trạng thái liên kết và cập nhật toggle thành bật.
- [ ] Khi người dùng từ chối quyền, đóng popup hoặc hủy thao tác, toggle trở về tắt.
- [ ] Khi cấp quyền thất bại, ứng dụng hiển thị thông báo phù hợp và không lưu trạng thái liên kết thành công.
- [ ] Không tạo liên kết trùng khi người dùng thao tác bật nhiều lần.

### AC-03: Đồng bộ Todo task

- [ ] Khi đã liên kết Google Calendar, Todo task đủ điều kiện đồng bộ được tạo thành sự kiện trên Google Calendar.
- [ ] Tiêu đề sự kiện khớp với tiêu đề Todo task.
- [ ] Mô tả sự kiện khớp với mô tả Todo task nếu có.
- [ ] Ngày, giờ bắt đầu và kết thúc được ánh xạ chính xác theo Todo task.
- [ ] Múi giờ được xử lý nhất quán, không làm lệch ngày hoặc giờ.
- [ ] Todo task không đủ thông tin thời gian không tạo sự kiện sai lệch.
- [ ] Đồng bộ lại cùng một Todo task không tạo sự kiện trùng lặp.
- [ ] Dữ liệu gốc và trạng thái hoàn thành của Todo task không bị thay đổi bởi thao tác đồng bộ.

### AC-04: Đồng bộ thông báo

- [ ] Cài đặt nhắc nhở của từng Todo task được ánh xạ sang thông báo sự kiện Google Calendar khi được API hỗ trợ.
- [ ] Các Todo task có cài đặt nhắc nhở khác nhau phải được xử lý độc lập.
- [ ] Todo task không bật nhắc nhở không bị tự ý thêm nhắc nhở.
- [ ] Trường hợp không thể ánh xạ cài đặt nhắc nhở phải được xử lý an toàn, không làm thay đổi cài đặt Todo gốc.

### AC-05: Tắt toggle và ngắt liên kết

- [ ] Khi tắt toggle, ứng dụng ngừng thực hiện đồng bộ mới.
- [ ] Trạng thái liên kết được cập nhật thành chưa liên kết.
- [ ] Thông tin xác thực Google được xóa hoặc thu hồi an toàn theo thiết kế.
- [ ] Sau khi ngắt liên kết, không có request đồng bộ mới được gửi tới Google Calendar.
- [ ] Todo task vẫn tồn tại và không bị sửa, xóa hoặc đánh dấu hoàn thành.
- [ ] Các sự kiện đã đồng bộ trước đó được giữ nguyên trên Google Calendar theo mặc định của task này.

### AC-06: Xử lý token và lỗi API

- [ ] Token được lưu trữ và sử dụng ở phía server, không trả token cho trình duyệt.
- [ ] Token hết hạn được làm mới an toàn nếu có refresh token hợp lệ.
- [ ] Khi refresh token thất bại, trạng thái liên kết được xử lý chính xác.
- [ ] Khi Google Calendar API lỗi, ứng dụng không làm mất dữ liệu Todo.
- [ ] Lỗi API có thể được ghi nhận để phục vụ kiểm tra nhưng không chứa token hoặc secret.
- [ ] Có xử lý phù hợp với lỗi mạng, timeout và giới hạn request của Google.

### AC-07: Bảo mật và tuân thủ kiến trúc

- [ ] Không gọi Supabase trực tiếp từ trình duyệt.
- [ ] Không import Supabase client trong file có `"use client"`.
- [ ] Không sử dụng `@supabase/auth-helpers-nextjs`.
- [ ] Không sử dụng Supabase `service_role` key.
- [ ] Không hardcode Supabase URL/key trong code, test hoặc tài liệu.
- [ ] Không đọc hoặc chỉnh sửa các file `.env*` ngoài `.env.example`.
- [ ] Không để lộ Google access token, refresh token hoặc client secret ở client.
- [ ] Callback/endpoint xử lý OAuth có kiểm tra tính hợp lệ của state và xử lý callback an toàn.
- [ ] Không triển khai chức năng đăng nhập ứng dụng bằng OAuth hoặc magic link.

### AC-08: Kiểm thử

- [ ] Có unit test cho xử lý bật/tắt liên kết.
- [ ] Có test cho trường hợp cấp quyền thành công, từ chối, hủy và lỗi.
- [ ] Có test cho ánh xạ Todo task sang sự kiện Google Calendar.
- [ ] Có test cho ánh xạ cài đặt thông báo.
- [ ] Có test đảm bảo đồng bộ lặp không tạo sự kiện trùng.
- [ ] Có test cho refresh token thành công và thất bại.
- [ ] Có test cho lỗi Google Calendar API, timeout và giới hạn request.
- [ ] Test sử dụng mock; không gọi Google API thật hoặc project Supabase thật.
- [ ] Build, test và lint chạy thành công theo cấu hình hiện có của dự án.

### AC-09: Tài liệu

- [ ] Cập nhật tài liệu mô tả cách bật/tắt liên kết Google Calendar.
- [ ] Cập nhật tài liệu mô tả luồng cấp quyền và callback.
- [ ] Cập nhật tài liệu về quy tắc đồng bộ Todo và thông báo.
- [ ] Cập nhật tài liệu cấu hình cần thiết trong `.env.example` nếu thực sự cần.
- [ ] Không ghi giá trị secret thật hoặc URL/key Supabase vào tài liệu.
- [ ] Ghi rõ cách chạy test với mock.

## 7. Yêu cầu kỹ thuật và kiểm thử

- Ưu tiên tái sử dụng kiến trúc, thư viện và quy ước hiện có trong dự án.
- Các thao tác gọi Google Calendar API và xử lý token phải được thực hiện ở phía server.
- Không đưa thông tin xác thực Google vào client bundle.
- Tách phần xử lý đồng bộ khỏi giao diện để có thể kiểm thử độc lập.
- Mock Google OAuth và Google Calendar API trong test.
- Kiểm thử các trường hợp thành công, thất bại, hủy thao tác, token hết hạn và đồng bộ lặp.
- Không thực hiện request tới dịch vụ thật trong quá trình test, build hoặc lint.

## 8. Ngoài phạm vi

- Đăng nhập ứng dụng bằng tài khoản Google.
- Thay đổi, xóa hoặc đánh dấu hoàn thành Todo task.
- Đồng bộ hai chiều từ Google Calendar về Todo, trừ khi có yêu cầu riêng.
- Quản lý nhiều Google account hoặc nhiều calendar, trừ khi sản phẩm xác nhận bổ sung.
- Deploy hoặc tạo mới project hạ tầng.

## 9. Quyết định đã chốt

Chi tiết và tiêu chí bổ sung AC-B1 đến AC-B7 nằm ở `work/plan.md`.

| Điểm | Quyết định | Ngày |
|---|---|---|
| Sự kiện khi ngắt liên kết | Giữ nguyên sự kiện đã tạo; chỉ thu hồi và xoá token | 2026-11-26 |
| Phạm vi đồng bộ | Đồng bộ cả Todo cũ và mới có ngày giờ | 2026-11-26 |
| Điều kiện tạo sự kiện | Todo có `due_at`; sự kiện bắt đầu tại đó, dài 1 giờ | 2026-11-26 |
| Đồng bộ thay đổi | Sửa Todo thì cập nhật sự kiện; xoá Todo hoặc bỏ ngày giờ thì xoá sự kiện | 2026-11-26 |
| Thông báo | Thêm nhắc nhở theo từng Todo: Tắt / đúng giờ / trước 5, 10, 30 phút / 1 giờ / 1 ngày; ánh xạ sang nhắc nhở popup | 2026-11-26 |
| Chế độ demo | Gỡ hẳn | 2026-11-26 |
| Thư viện, commit | Không thêm thư viện, không commit | 2026-11-26 |
| Quên mật khẩu, nút mắt | Gộp vào task này; quên mật khẩu qua liên kết email; nút mắt ở mọi ô mật khẩu | 2026-11-27 |

---

**Kết quả mong đợi:** Người dùng có thể chủ động liên kết/ngắt liên kết Google Calendar trong Cài đặt; các Todo task đủ điều kiện được đồng bộ thành sự kiện trên lịch Google với thông tin và thông báo tương ứng; toàn bộ quá trình an toàn, có kiểm thử mock và không vi phạm các giới hạn kỹ thuật đã nêu.