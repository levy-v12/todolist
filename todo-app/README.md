# Todo App

Ứng dụng todo bằng Next.js (App Router, TypeScript), Tailwind CSS và Supabase (đăng nhập + Postgres). Có thể deploy lên Vercel.

Hiện app có:

- Trang `/login`: đăng nhập bằng email + mật khẩu. Có liên kết sang `/register` và "Quên mật khẩu?" (sang `/forgot-password`).
- Trang `/register`: đăng ký bằng email + mật khẩu. Có liên kết về `/login`.
- Trang `/forgot-password` và `/reset-password`: quên và đặt lại mật khẩu (xem mục "Quên mật khẩu").
- Mọi ô mật khẩu (đăng nhập, đăng ký, đặt lại mật khẩu) có nút mắt để ẩn/hiện mật khẩu.
- Trang `/`: xem email đang đăng nhập ở khối tài khoản cuối sidebar trái; bấm khối này mở menu "Đăng xuất" (Escape hoặc bấm ra ngoài để đóng menu); thêm todo, xem danh sách todo của chính mình (mới nhất ở trên). Mỗi todo có:
  - Checkbox đánh dấu hoặc bỏ đánh dấu hoàn thành. Việc đã xong hiện gạch ngang.
  - Nút "Sửa" để sửa tiêu đề tại chỗ, kèm nút "Lưu" và "Huỷ".
  - Nút "Xoá". Có hộp xác nhận trước khi xoá.
  - Hạn (trước đây là "Ngày giờ hẹn") và ô "Nhắc nhở (Google Calendar)", dùng cho đồng bộ Google Calendar (xem mục "Liên kết Google Calendar"). Trạng thái, ưu tiên, danh mục, ngày bắt đầu xem mục "Phiên bản 1" bên dưới.
- Nút "Cài đặt" (ở sidebar trái): có công tắc "Liên kết Google Calendar".

Danh sách tự cập nhật sau mỗi thao tác. Tiêu đề (khi thêm và khi sửa) dài 1-200 ký tự sau khi bỏ khoảng trắng hai đầu.

`/login`, `/register` và `/forgot-password` vào được khi chưa đăng nhập. Người đã đăng nhập vào các trang này được chuyển về `/`. Chưa đăng nhập mà vào `/` thì được chuyển sang `/login`. `/reset-password` cần có phiên (chưa đăng nhập thì bị chuyển đi). Route `/auth/confirm` luôn cho đi tiếp.

Mọi truy vấn Supabase chạy phía server. Mỗi người chỉ thấy todo của mình nhờ Row Level Security.

## Phiên bản 1: trạng thái, ưu tiên, danh mục, thời hạn, lọc, sắp xếp, dashboard

Mỗi todo có thêm:

- **Trạng thái**: "Cần làm" (mặc định), "Đang làm", "Hoàn thành". Tick checkbox là "Hoàn thành", bỏ tick là "Cần làm".
- **Ưu tiên**: "Cao", "Trung bình", "Thấp", hoặc để trống ("Không chọn"). Không có mặc định. Ô trống thì không hiện nhãn.
- **Danh mục**: "Công việc", "Cá nhân", "Học tập", hoặc để trống ("Không chọn"). Không có mặc định.
- **Bắt đầu** (tuỳ chọn) và **Hạn** (tuỳ chọn). Bắt đầu không được sau hạn. Việc có hạn đã qua và chưa hoàn thành hiện nhãn "Quá hạn". Việc không có hạn không bao giờ quá hạn.

Lọc và sắp xếp, hiện ở hàng dưới thanh tìm kiếm:

- **Trạng thái**, **Ưu tiên**: chọn một giá trị hoặc "Tất cả". Chọn một mức ưu tiên thì loại việc không có ưu tiên.
- **Sắp xếp**: "Mới tạo nhất" (mặc định), "Cũ nhất", "Hạn gần nhất", "Ngày bắt đầu sớm nhất", "Ưu tiên cao nhất". Việc thiếu ngày xếp cuối; việc không có ưu tiên xếp sau "Thấp".
- Thứ tự áp dụng: sidebar ("Tất cả note", "Hôm nay") → tìm kiếm → trạng thái → ưu tiên → sắp xếp. "Xoá bộ lọc" đặt lại sidebar, tìm kiếm, trạng thái và ưu tiên; sắp xếp giữ nguyên.
- Tab "Tất cả", "Cần làm", "Đang làm", "Hoàn thành", "Hôm nay" lọc tiếp trên kết quả sau các bộ lọc trên.

Dashboard ở đầu trang: năm thẻ "Tổng số", "Hoàn thành", "Đang thực hiện", "Cần làm", "Quá hạn", kèm "Hoàn thành {x}%". Dashboard đếm trên toàn bộ việc, không theo bộ lọc hay tìm kiếm.

Chi tiết và quyết định: SRS-TASKV1 (`06-cong-viec-v1.md`, nằm ngoài repo này).

## Yêu cầu

- Node.js (bản phát triển dùng Node.js 24) và npm.
- Một project Supabase của bạn.

Các lệnh bên dưới chạy trong thư mục `todo-app/`.

## Cài đặt

```bash
npm install
```

## Biến môi trường

App cần hai biến để chạy. Ba biến Google chỉ cần khi muốn dùng liên kết Google Calendar:

| Biến | Ý nghĩa |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL của project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (công khai, dạng `sb_publishable_...`) của project Supabase |
| `GOOGLE_CLIENT_ID` | *(Cần cho Google Calendar)* OAuth Client ID từ Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | *(Cần cho Google Calendar)* OAuth Client Secret từ Google Cloud Console. Chỉ chạy phía server, không đặt tiền tố `NEXT_PUBLIC_` |
| `GOOGLE_REDIRECT_URI` | *(Tuỳ chọn)* Redirect URI gửi cho Google. Bỏ trống thì app dùng `<origin của app>/api/google-calendar/callback` |

Thiếu `GOOGLE_CLIENT_ID` hoặc `GOOGLE_CLIENT_SECRET` thì app vẫn chạy bình thường. Chỉ việc liên kết Google Calendar không dùng được: cửa sổ liên kết báo chưa cấu hình và công tắc giữ ở trạng thái tắt.

Tạo `.env.local` từ file mẫu:

```bash
cp .env.example .env.local
```

Mở `.env.local` và điền giá trị. File `.env.example` cần có các dòng sau (thêm vào nếu thiếu). Lấy URL và Publishable key trong Supabase tại Project Settings, API Keys. Lấy hai giá trị Google ở bước "Cấu hình Google Cloud Console" trong mục "Liên kết Google Calendar":

```
NEXT_PUBLIC_SUPABASE_URL=<URL project Supabase của bạn>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key của bạn>
GOOGLE_CLIENT_ID=<OAuth Client ID của bạn>
GOOGLE_CLIENT_SECRET=<OAuth Client Secret của bạn>
# Tuỳ chọn. Bỏ trống thì dùng <origin của app>/api/google-calendar/callback
GOOGLE_REDIRECT_URI=
```

Lưu ý:

- Chỉ dùng Publishable key (`sb_publishable_...`). Không dùng khóa `service_role` hay secret key (`sb_secret_...`).
- Không bao giờ đặt key bí mật vào biến có tiền tố `NEXT_PUBLIC_`.
- Không commit `.env.local`. `.gitignore` đã bỏ qua mọi file `.env*` trừ `.env.example`.
- Thiếu biến Supabase thì app báo lỗi nêu tên biến còn thiếu. Lỗi này xảy ra lúc xử lý request, không xảy ra lúc build.

## Tạo bảng `todos` (migration)

Có tám file migration trong `supabase/migrations/`. Chạy theo thứ tự:

1. `20260101000000_create_todos.sql`
2. `20260102000000_todos_update_delete.sql`
3. `20260103000000_todos_tighten_grants.sql`
4. `20260104000000_todos_schedule_and_google_calendar.sql`
5. `20260105000000_todos_content_and_attachments.sql`
6. `20260106000000_todos_repeat_and_media_attachments.sql`
7. `20260107000000_todos_reminder_and_google_cleanup.sql`
8. `20260108000000_todos_status_priority_category_start.sql`

**Phải dán NỘI DUNG của file vào SQL Editor, không dán đường dẫn file.** Mở file bằng trình soạn thảo, chép toàn bộ nội dung, rồi dán vào.

Chạy trong Supabase, với từng file theo thứ tự trên:

1. Mở project trên Supabase, vào SQL Editor.
2. Tạo query mới.
3. Dán toàn bộ nội dung một file migration.
4. Bấm Run.
5. Lặp lại bước 2-4 với các file còn lại.

Đã chạy file nào từ trước thì chỉ cần chạy thêm các file còn lại, vẫn theo thứ tự.

File thứ nhất tạo bảng `todos`, bật Row Level Security, và thêm policy cho vai trò `authenticated`: chỉ `select` và `insert` các dòng có `user_id = auth.uid()`. Chạy lại file này lần thứ hai sẽ lỗi vì bảng đã có.

File thứ hai thêm policy `update` và `delete` cho vai trò `authenticated` với các dòng có `user_id = auth.uid()`. File này có lệnh cấp quyền `update` chỉ trên cột `title` và `is_done`, nhưng giới hạn theo cột chỉ có hiệu lực sau khi chạy file thứ ba. Không có policy nào cho `anon`. File này chạy lại an toàn.

File thứ ba siết quyền trên bảng `todos`. Supabase mặc định cấp toàn quyền trên bảng mới ở schema `public` cho `anon` và `authenticated`, nên lệnh cấp quyền theo cột ở file thứ hai không thu hẹp được gì. File thứ ba thu hồi mọi quyền của `anon` và `authenticated` trên `public.todos`, rồi cấp lại cho `authenticated` đúng phần app cần: `select`, `insert`, `update` chỉ trên cột `title` và `is_done`, và `delete`. File này không đổi policy nào, không đụng tới `service_role` và `postgres`, và chạy lại an toàn. Hai câu truy vấn kiểm tra quyền nằm trong chú thích đầu file.

File thứ tư thêm cột hẹn ngày giờ `due_at`, hai cột `google_event_id` và `google_event_link` cho `todos`, và tạo bảng `google_calendar_connections` (một dòng cho mỗi người dùng, bật Row Level Security, policy theo `user_id = auth.uid()`). File thứ năm thêm cột `content` và `attachments` cùng bucket Storage `note-attachments`. File thứ sáu thêm cột `repeat_rule` và mở rộng bucket cho video MP4, âm thanh MP3 và WAV. Cả ba file chạy lại an toàn.

File thứ bảy (mới) thêm cột `todos.reminder_minutes` (nhắc nhở theo từng todo) và cột `google_calendar_connections.needs_reauth`. File này cũng dọn dữ liệu của chế độ demo đã bị gỡ: dòng kết nối `mode = 'demo'` bị đặt về chưa liên kết (xoá token, `enabled = false`), và `google_event_id` bắt đầu bằng `demo-` bị xoá khỏi todo. File này chạy lại an toàn. Phải chạy file này thì nhắc nhở và đồng bộ Google Calendar mới hoạt động đủ: chưa chạy thì lưu kết nối và đồng bộ sẽ báo lỗi.

File thứ tám (mới, chạy sau file thứ bảy) thêm cột `status` (mặc định `todo`), `priority`, `category` (để trống, không mặc định) và `start_at`, kèm ràng buộc giá trị và `start_at` không sau `due_at`. Dữ liệu cũ: việc đã xong thành "Hoàn thành", việc còn lại giữ "Cần làm"; ưu tiên, danh mục, ngày bắt đầu để trống. File này mở quyền cập nhật bốn cột mới cho `authenticated`, không đổi RLS. Chưa chạy file này thì đổi trạng thái, và lưu ưu tiên, danh mục, ngày bắt đầu, sẽ báo lỗi.

Chưa chạy file thứ hai thì Sửa, Xoá và đánh dấu hoàn thành sẽ báo lỗi.

### Lỗi thường gặp khi chạy migration

| Thông báo lỗi | Nguyên nhân và cách xử lý |
|---|---|
| `syntax error at or near "todo"` | Đã dán đường dẫn file thay vì nội dung. Dán lại toàn bộ nội dung file. |
| `relation "public.todos" does not exist` | Chạy file thứ hai hoặc thứ ba khi chưa chạy file thứ nhất. Chạy file thứ nhất trước, rồi lần lượt các file sau. |

## Chạy app

| Việc | Lệnh |
|---|---|
| Chạy dev (http://localhost:3000) | `npm run dev` |
| Build | `npm run build` |
| Chạy bản build | `npm start` |
| Test | `npm test` |
| Lint | `npm run lint` |

### Cảnh báo hydrate trong console khi chạy dev

Thẻ `<html>` trong `app/layout.tsx` có `suppressHydrationWarning`. Một số tiện ích trình duyệt chèn class `mdl-js` và thuộc tính `data-yd-*` vào `<html>` trước khi React hydrate, làm HTML lệch với server. Cảnh báo này chỉ hiện trong console khi chạy dev (`npm run dev`). Muốn console sạch, tắt tiện ích hoặc mở cửa sổ ẩn danh.

### Chạy test với mock

```bash
npm test
```

`npm test` chạy vitest một lần (`vitest run`). Test không cần mạng và không cần `.env.local`. Supabase được mock bằng bản giả trong bộ nhớ (`tests/helpers/fake-supabase.ts`), còn Google OAuth và Google Calendar API được mock bằng cách thay `fetch`. Không có request nào tới Google hay Supabase thật. Các test chính cho Google Calendar nằm ở `tests/google-calendar*.test.ts` và `tests/reminders.test.ts`, cho quên mật khẩu ở `tests/forgot-password-action.test.ts`, `tests/reset-password-action.test.ts`, `tests/auth-confirm-route.test.ts`, `tests/password-field.test.tsx`.

## Đăng ký và xác nhận email

Supabase mặc định bật xác nhận email. Khi đó:

1. Người dùng đăng ký ở `/register`. Chưa có phiên đăng nhập ngay.
2. Trang `/register` hiện thông báo: "Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản rồi đăng nhập."
3. Người dùng bấm liên kết trong email xác nhận, rồi vào `/login` để đăng nhập.
4. Nếu đăng nhập khi chưa xác nhận, trang `/login` hiện thông báo "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn."

Muốn đăng ký xong vào luôn, tắt xác nhận email trong Supabase (Authentication, cài đặt đăng nhập bằng Email). Khi đó đăng ký thành công sẽ chuyển thẳng về `/`.

App không có route riêng để xử lý liên kết xác nhận đăng ký. Route `/auth/confirm` chỉ phục vụ đặt lại mật khẩu (xem mục "Quên mật khẩu"). Khi deploy, hãy đặt Site URL và Redirect URLs trong Supabase (Authentication, URL Configuration) trỏ về địa chỉ của app, để liên kết trong email không trỏ về `localhost`.

## Quên mật khẩu

Luồng đặt lại mật khẩu bằng liên kết trong email:

1. Ở `/login`, bấm "Quên mật khẩu?" để vào `/forgot-password`.
2. Nhập email rồi gửi. Server Action `requestPasswordReset` gọi Supabase gửi email đặt lại mật khẩu. Dù email có đăng ký hay không, trang đều hiện cùng một thông báo: "Nếu email này đã đăng ký, chúng tôi đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư." Email để trống hoặc gửi lỗi (kể cả vượt giới hạn tần suất) thì hiện thông báo lỗi tiếng Việt.
3. Người dùng bấm liên kết trong email. Liên kết tới `GET /auth/confirm`. Route này xác minh `token_hash` với Supabase, tạo phiên rồi chuyển tới `/reset-password`.
4. Ở `/reset-password`, nhập mật khẩu mới và nhập lại. Mật khẩu dài ít nhất 6 ký tự và hai ô phải khớp. Server Action `updatePassword` cập nhật mật khẩu, thành công thì chuyển về `/`.

Quy tắc của route `/auth/confirm` (`app/auth/confirm/route.ts`):

- Chỉ nhận `type=recovery` kèm `token_hash`. Route không thể dùng làm đường đăng nhập bằng magic link.
- Xác minh thành công thì luôn chuyển tới `/reset-password` của chính origin của app. Route bỏ qua mọi tham số `next`, nên không thể bị dùng để chuyển hướng ra ngoài.
- Liên kết sai, thiếu tham số hoặc hết hạn thì chuyển về `/forgot-password` kèm thông báo "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại yêu cầu."
- Không nhận tham số `code` (PKCE). Chỉ nhận `token_hash`.

`/reset-password` chỉ dùng được khi có phiên. Chưa có phiên thì bị chuyển đi.

### Cấu hình bắt buộc trong Supabase Dashboard

Làm cả hai bước, nếu không thì liên kết trong email không chạy.

1. **Redirect URLs.** Vào Authentication, URL Configuration. Đặt Site URL đúng địa chỉ của app. Thêm vào Redirect URLs địa chỉ của route xác nhận:
   - `http://localhost:3000/auth/confirm` (khi chạy local)
   - `https://<miền-của-bạn>/auth/confirm` (khi deploy)

   App gửi `redirectTo` dạng `<origin của request>/auth/confirm` (không có tham số nào kèm theo). Khai báo đúng địa chỉ này cho từng origin. Nếu trước đây đã khai báo dạng có `?next=/reset-password` thì bỏ mục đó.
2. **Mẫu email "Reset Password".** Vào Authentication, Email Templates, chọn "Reset Password". Đổi liên kết trong mẫu thành:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Đặt lại mật khẩu</a>
   ```

   Mẫu này dựa vào Site URL, nên Site URL trong Supabase phải trỏ đúng miền của app: `http://localhost:3000` khi chạy dev, miền Vercel của app khi deploy. Site URL sai thì liên kết trong email trỏ sai nơi.

**Mẫu mặc định `{{ .ConfirmationURL }}` không chạy với app này.** Route `/auth/confirm` không nhận `code` nên người dùng bấm liên kết mặc định sẽ bị chuyển về `/forgot-password` với thông báo liên kết không hợp lệ.

Hai bước cấu hình trên và toàn bộ luồng email chưa được thử với project Supabase thật. Test dùng Supabase mock (xem mục "Chạy test với mock").

### Nút ẩn/hiện mật khẩu

Mọi ô mật khẩu ở `/login`, `/register` và `/reset-password` (cả hai ô) có nút mắt ở cuối ô (`PasswordField` trong `app/auth-form.tsx`):

- Mặc định mật khẩu bị ẩn. Bấm nút để hiện, bấm lại để ẩn.
- Nút là `type="button"` nên không gửi form.
- Nhãn đọc màn hình đổi theo trạng thái: "Hiện mật khẩu" và "Ẩn mật khẩu". Nút có `aria-pressed`, dùng được bằng bàn phím và có viền focus (`:focus-visible`).
- Mỗi ô có nút riêng, đổi trạng thái độc lập.

## Liên kết Google Calendar

Todo có ngày giờ được đồng bộ thành sự kiện trên Google Calendar của người dùng. OAuth ở đây chỉ để người dùng cấp quyền cho app truy cập lịch. App không đăng nhập bằng Google.

### Bật và tắt liên kết

Trong Cài đặt (nút "Cài đặt" ở trang `/`) có mục "Liên kết Google Calendar" với công tắc. Công tắc phản ánh trạng thái đã lưu ở server, nên tải lại trang không làm lệch.

Bật:

1. Bật công tắc. App mở hộp "Cửa sổ liên kết Google Calendar".
2. Bấm "Tiếp tục với Google". App mở cửa sổ popup tới Google để cấp quyền.
3. Cấp quyền thành công thì popup báo kết quả về cửa sổ chính, công tắc chuyển sang bật, Cài đặt hiện email tài khoản Google và app đồng bộ các todo có ngày giờ.
4. Từ chối thì không lưu liên kết, công tắc vẫn tắt và có thông báo. Việc dùng Todo không bị gián đoạn.
5. Khi đang chờ, nút đổi thành "Mở lại cửa sổ cấp quyền Google". App không tự phát hiện việc đóng popup: nếu bạn đóng popup, hộp vẫn chờ; bấm nút mở lại hoặc "Huỷ".

Giới hạn: trình duyệt không có `BroadcastChannel` thì kết quả có thể không về cửa sổ chính. Nếu đã bấm "Huỷ" mà popup vẫn hoàn tất, liên kết vẫn được lưu và công tắc chỉ cập nhật sau khi tải lại trang.

Bật nhiều lần không tạo liên kết trùng: mỗi người dùng chỉ có một dòng trong `google_calendar_connections`.

Tắt:

1. Tắt công tắc. Server Action `disconnectGoogleCalendar` chạy.
2. Access token và refresh token đã lưu bị xoá khỏi bảng, `enabled` về `false`. Sau đó app thu hồi token ở Google (cố gắng hết mức, lỗi thu hồi không làm hỏng việc tắt).
3. App dừng đồng bộ: không còn request nào tới Google Calendar.
4. Các sự kiện đã tạo trên Google Calendar được giữ nguyên, app không xoá. Todo không bị sửa hay xoá.

Sau khi tắt, sửa hoặc xoá todo không còn ảnh hưởng tới các sự kiện cũ trên Google Calendar. Muốn bỏ sự kiện thì xoá trực tiếp trên Google Calendar.

Nếu Google báo quyền đã hết hạn hoặc bị thu hồi, kết nối tự chuyển về chưa liên kết và Cài đặt nhắc "Hãy bật lại công tắc để liên kết lại".

### Cấu hình Google Cloud Console

1. Trong Google Cloud Console, bật Google Calendar API cho project của bạn và cấu hình màn hình đồng ý OAuth (OAuth consent screen). Nếu màn hình này đang ở chế độ thử nghiệm, thêm tài khoản Google cần dùng vào danh sách người dùng thử.
2. Tạo OAuth Client ID loại Web application.
3. Thêm vào Authorized redirect URIs, khớp chính xác với giá trị app gửi:
   - `http://localhost:3000/api/google-calendar/callback` (khi chạy local)
   - `https://<miền-của-bạn>/api/google-calendar/callback` (khi deploy)

   Nếu đặt `GOOGLE_REDIRECT_URI` thì thêm đúng giá trị đó.
4. Đưa Client ID và Client Secret vào biến `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` (xem mục "Biến môi trường"). Không commit hai giá trị này.

### Luồng cấp quyền và callback

1. Popup mở `GET /api/google-calendar/connect`. Route kiểm tra đã đăng nhập (chưa thì chuyển về `/login`). Chưa cấu hình `GOOGLE_CLIENT_ID` hoặc `GOOGLE_CLIENT_SECRET` thì trả thông báo lỗi và không chuyển hướng.
2. Route sinh `state` ngẫu nhiên, lưu vào cookie `gcal_oauth_state` (`httpOnly`, `sameSite=lax`, sống 10 phút, `secure` khi chạy https), rồi chuyển hướng tới Google.
3. Google cấp hoặc từ chối quyền rồi chuyển về `GET /api/google-calendar/callback`.
4. Callback kiểm tra đã đăng nhập, rồi so `state` trên URL với cookie (so sánh hằng thời gian). Không khớp hoặc thiếu thì từ chối trước mọi việc khác. Cookie `state` bị xoá trong mọi phản hồi, nên dùng được một lần.
5. Nếu Google trả `error` (ví dụ người dùng từ chối) thì báo lỗi bằng thông báo cố định và không lưu gì.
6. Callback đổi `code` lấy token ở phía server. Token phải có quyền `calendar.events` và có refresh token. Thiếu một trong hai thì thu hồi token vừa cấp và không lưu.
7. Callback lưu token vào `google_calendar_connections` (ghi đè theo `user_id`, đặt `needs_reauth = false`), rồi đồng bộ các todo có ngày giờ. Lưu lỗi thì thu hồi token và báo lỗi. Đồng bộ lỗi thì vẫn báo đã liên kết kèm cảnh báo, bấm "Đồng bộ ngay" để thử lại.
8. Callback trả một trang HTML nhỏ gửi kết quả về cửa sổ chính (cùng origin) qua `postMessage` và `BroadcastChannel` `todo-note-google-calendar`, rồi thử đóng popup; trang nhắc bạn có thể tự đóng cửa sổ. Cửa sổ chính xử lý kết quả một lần. Trang này chỉ chứa email và thông báo, không chứa token. Trang cấp quyền của Google gửi `cross-origin-opener-policy: same-origin` nên popup có thể mất `window.opener`; vì vậy cần `BroadcastChannel`.

Phạm vi quyền (scope) app xin:

| Scope | Lý do |
|---|---|
| `https://www.googleapis.com/auth/calendar.events` | Tạo, sửa và xoá sự kiện cho các todo |
| `https://www.googleapis.com/auth/userinfo.email` | Chỉ để hiện email tài khoản đang liên kết trong Cài đặt |

App xin `access_type=offline` và `prompt=consent` để Google cấp refresh token.

Token chỉ được lưu và dùng ở phía server. Trình duyệt không nhận token: trang `/` chỉ đọc `enabled`, `mode`, `google_email`, `needs_reauth` của kết nối. Log và thông báo lỗi chỉ ghi loại lỗi và mã HTTP, không ghi token hay secret.

### Quy tắc đồng bộ Todo

- Chỉ todo có ngày giờ (`due_at`) mới có sự kiện. Todo không có ngày giờ thì không tạo sự kiện.
- Sự kiện bắt đầu đúng lúc `due_at` và dài 1 giờ. Giờ gửi theo UTC, Google hiển thị theo múi giờ lịch của người dùng.
- Tiêu đề sự kiện bằng đúng tiêu đề todo.
- Mô tả sự kiện là nội dung chi tiết của todo ở dạng văn bản thuần, tối đa 8000 ký tự. Todo không có nội dung thì mô tả rỗng.
- Todo có quy tắc lặp thì sự kiện có quy tắc lặp tương ứng (`recurrence`).
- Đánh dấu hoàn thành không đổi sự kiện.
- Không tạo trùng: id sự kiện suy ra từ id todo, và id sự kiện được lưu vào `todos.google_event_id` (cùng `google_event_link`). Đồng bộ lại thì cập nhật sự kiện cũ. Nếu Google báo id đã có thì app cập nhật sự kiện đó. Nếu sự kiện đã bị xoá trên Google thì app tạo lại.
- Đồng bộ chỉ ghi `google_event_id` và `google_event_link` vào todo, không đổi cột nào khác.

Khi nào đồng bộ:

| Thao tác | Ảnh hưởng tới sự kiện |
|---|---|
| Bật liên kết thành công, hoặc bấm "Đồng bộ ngay" | Đồng bộ mọi todo có ngày giờ, kể cả todo đã có từ trước |
| Thêm todo có ngày giờ | Tạo sự kiện |
| Sửa tiêu đề, hoặc sửa chi tiết khi todo còn ngày giờ | Cập nhật sự kiện |
| Bỏ ngày giờ của todo | Xoá sự kiện và xoá liên kết khỏi todo |
| Xoá todo | Xoá sự kiện. Lỗi từ Google không làm hỏng việc xoá todo |

Khi tắt liên kết, mọi dòng trên không còn gọi Google.

### Quy tắc nhắc nhở

Mỗi todo có cài đặt "Nhắc nhở (Google Calendar)" ở form thêm và ở chi tiết todo. Giá trị lưu ở `todos.reminder_minutes`:

| Lựa chọn | `reminder_minutes` | Gửi sang Google |
|---|---|---|
| Tắt (mặc định) | `null` | Không có nhắc nhở |
| Đúng giờ | `0` | Một nhắc nhở dạng popup, 0 phút |
| Trước 5 phút | `5` | Popup, 5 phút |
| Trước 10 phút | `10` | Popup, 10 phút |
| Trước 30 phút | `30` | Popup, 30 phút |
| Trước 1 giờ | `60` | Popup, 60 phút |
| Trước 1 ngày | `1440` | Popup, 1440 phút |

- App luôn đặt `useDefault = false` khi gửi, nên Google không tự thêm nhắc nhở mặc định. Todo tắt nhắc nhở thì sự kiện không có nhắc nhở nào.
- Mỗi todo được xử lý độc lập.
- Giá trị không ánh xạ được (không phải số nguyên, hoặc ngoài khoảng 0 đến 40320 phút theo giới hạn của Google) thì sự kiện được gửi không có nhắc nhở. Giá trị trong todo không bị sửa.
- App chỉ dùng nhắc nhở dạng popup của Google, không dùng nhắc nhở qua email.

### Token hết hạn, mất quyền, lỗi và giới hạn request

- Access token hết hạn (hoặc còn dưới 60 giây) thì server làm mới bằng refresh token và lưu token mới. Google trả 401 giữa chừng thì làm mới đúng một lần rồi gọi lại.
- Refresh token hết hạn, bị thu hồi (`invalid_grant`) hoặc không có: app xoá token, đặt `enabled = false` và `needs_reauth = true`. Cài đặt nhắc người dùng liên kết lại. Todo không bị ảnh hưởng.
- Lỗi tạm thời khi làm mới token (mạng, Google lỗi) không làm ngắt liên kết.
- Nếu người dùng ngắt liên kết đúng lúc app đang làm mới token thì token mới không được lưu, lượt đồng bộ dừng và báo "Kết nối Google Calendar đã được ngắt. Đồng bộ đã dừng." Trường hợp này không đặt `needs_reauth`.
- Mỗi request tới Google có timeout 10 giây, tối đa 3 lần gọi. Thử lại với lỗi mạng, timeout, 429, 5xx và 403 do vượt hạn mức. Chờ 0,5 giây rồi 1 giây giữa các lần, hoặc theo `Retry-After` (tối đa 5 giây).
- Hết số lần thử mà vẫn lỗi (mạng, hạn mức, Google lỗi, mất quyền) thì lượt đồng bộ dừng và báo lỗi. Lỗi riêng của từng sự kiện thì bỏ qua sự kiện đó và đi tiếp. Todo luôn được lưu. Todo chưa đồng bộ hiện "Chờ đồng bộ" trong Cài đặt, bấm "Đồng bộ ngay" để thử lại. App không tự thử lại ở chế độ nền.
- Thông báo lỗi là chuỗi cố định, không chứa token hay nội dung phản hồi của Google.

Các hành vi trên được kiểm bằng test với mock. Chưa chạy với Google thật.

## Deploy lên Vercel

1. Đẩy code lên một repo Git (GitHub, GitLab hoặc Bitbucket).
2. Trên Vercel, tạo project mới từ repo đó. Next.js được nhận diện tự động, không cần cấu hình build riêng (lệnh build là `npm run build`). Nếu `todo-app/` không phải thư mục gốc của repo, đặt Root Directory thành `todo-app`.
3. Trong Project Settings, Environment Variables, khai báo các biến cho các môi trường cần dùng (Production, và Preview nếu có dùng):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` (nếu dùng Google Calendar)
   - `GOOGLE_REDIRECT_URI` (tuỳ chọn)
4. Deploy. Nếu thêm hoặc đổi biến sau khi đã deploy, deploy lại để biến có hiệu lực.
5. Đặt Site URL và Redirect URLs trong Supabase trỏ về địa chỉ Vercel của app (xem mục "Đăng ký và xác nhận email"). Thêm `https://<miền-của-bạn>/auth/confirm` và sửa mẫu email "Reset Password" như ở mục "Quên mật khẩu".
6. Nếu dùng Google Calendar, thêm `https://<miền-của-bạn>/api/google-calendar/callback` vào Authorized redirect URIs trong Google Cloud Console.

## Cấu trúc chính

| Đường dẫn | Nội dung |
|---|---|
| `app/page.tsx` | Trang chủ `/` |
| `app/login/` | Trang `/login` và Server Action `signIn`, `signUp`, `signOut` (`actions.ts`) |
| `app/register/` | Trang `/register` |
| `app/forgot-password/`, `app/reset-password/` | Trang `/forgot-password`, `/reset-password` và Server Action `requestPasswordReset`, `updatePassword` (`actions.ts`) |
| `app/auth/confirm/route.ts` | Route `GET /auth/confirm`: xác nhận liên kết đặt lại mật khẩu |
| `app/auth-page.tsx`, `app/auth-form.tsx` | Khung trang, form email + mật khẩu dùng chung, form quên/đặt lại mật khẩu và `PasswordField` (nút mắt) |
| `app/todo-item.tsx` | Một dòng todo: checkbox hoàn thành, sửa tại chỗ, xoá |
| `app/actions.ts` | Server Action `addTodo`, `setTodoStatus`, `setTodoDone`, `updateTodoTitle`, `deleteTodo`, `updateTodoDetails`, `disconnectGoogleCalendar`, `syncGoogleCalendarNow` |
| `app/api/google-calendar/connect/`, `app/api/google-calendar/callback/` | Route bắt đầu luồng cấp quyền Google và route callback |
| `app/google-calendar-modals.tsx` | Cài đặt (công tắc "Liên kết Google Calendar") và hộp liên kết |
| `lib/google-calendar.ts`, `lib/google-calendar-popup.ts` | OAuth, token, gọi Google Calendar API, đồng bộ; trang HTML của popup |
| `lib/reminders.ts` | Các lựa chọn nhắc nhở và ánh xạ sang `reminders` của Google |
| `lib/todos.ts` | Kiểm tra tiêu đề (1-200 ký tự), id, trạng thái, ưu tiên, danh mục, ngày bắt đầu/hạn |
| `lib/todo-views.ts` | Lọc, sắp xếp, tab, dashboard, quá hạn |
| `lib/supabase/` | Client Supabase phía server, đọc biến môi trường, làm mới phiên, quy tắc chuyển hướng (`auth-routes.ts`) |
| `proxy.ts` | Làm mới phiên và chuyển hướng theo trạng thái đăng nhập (Next.js 16 gọi là `proxy`, thay cho `middleware`) |
| `supabase/migrations/` | Tám file migration SQL (xem mục "Tạo bảng `todos`") |
| `tests/` | Test vitest |
