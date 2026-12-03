# 01 SRS — Tài khoản: đăng ký, đăng nhập, đăng xuất, quên mật khẩu

| Trường | Giá trị |
|--------|---------|
| Feature | Tài khoản: đăng ký, đăng nhập, đăng xuất bằng email + mật khẩu; quên và đặt lại mật khẩu; nút ẩn/hiện mật khẩu; chuyển hướng theo trạng thái đăng nhập. |
| ID | SRS-AUTH |
| Date | 27/11/2026, múi giờ Asia/Saigon. |
| Status | Code có trên nhánh `task/TASK-003`, chưa commit. Chỉ có test với Supabase mock; chưa chạy với Supabase thật. |
| Version | 1.0 |
| Module | Tài khoản / Xác thực. |
| Written by | Claude. Người đọc chính là BA và Tester. |

Nguồn đối chiếu: repo `todo-app/`, nhánh `task/TASK-003`, commit gốc `f5c694e` cộng thay đổi chưa commit. Code là nguồn đúng khi khác tài liệu cũ. Đường dẫn file trong tài liệu tính từ `todo-app/`.

## 1. Business Context & Objectives — Bối cảnh và mục tiêu

Mỗi người dùng chỉ thấy todo của mình, nên app cần tài khoản riêng. Supabase Auth lưu tài khoản; app chỉ gọi Supabase từ phía server.

| Thuật ngữ | Ý nghĩa |
|-----------|---------|
| Phiên | Trạng thái đăng nhập Supabase lưu trong cookie. |
| Proxy | `proxy.ts` gọi `updateSession` (`lib/supabase/proxy.ts`): làm mới phiên và chuyển hướng ở mỗi request. |
| Liên kết khôi phục | Liên kết trong email "Reset Password", trỏ tới `/auth/confirm?token_hash=…&type=recovery`. |
| Trang khách | `/login`, `/register`, `/forgot-password` (`AUTH_PAGES` trong `lib/supabase/auth-routes.ts`). |

## 2. Scope of Work — Phạm vi

**Trong phạm vi:** đăng ký, đăng nhập, đăng xuất bằng email + mật khẩu; quên mật khẩu qua liên kết email; đặt mật khẩu mới; nút mắt ẩn/hiện mật khẩu; chuyển hướng theo trạng thái đăng nhập.

**Ngoài phạm vi:** OAuth, magic link, đổi email, đổi mật khẩu khi biết mật khẩu cũ, xoá tài khoản, route xử lý liên kết xác nhận email đăng ký.

## 3. Actors — Vai trò

| Vai trò | Mô tả |
|---------|-------|
| Khách | Chưa có phiên. |
| Người dùng đã đăng nhập | Có phiên hợp lệ, gồm cả phiên tạo ra khi bấm liên kết khôi phục. |
| Supabase Auth | Dịch vụ ngoài: lưu tài khoản, gửi email, cấp phiên. |

## 4. Preconditions — Điều kiện

* App có biến môi trường `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`lib/supabase/env.ts`).
* Luồng email cần cấu hình trong Supabase Dashboard theo README mục "Cấu hình bắt buộc trong Supabase Dashboard": Site URL, Redirect URL `<origin>/auth/confirm`, mẫu email "Reset Password".
* Dữ liệu thử: một tài khoản đã đăng ký và đã xác nhận, một email chưa đăng ký, một hộp thư nhận được email thử.

## 5. User Interface — Giao diện và luồng thao tác

| Màn | Tiêu đề tab | Thành phần |
|-----|-------------|------------|
| `/login` | Đăng nhập - Việc cần làm | Ô "Email", ô "Mật khẩu" có nút mắt, nút "Đăng nhập", liên kết "Quên mật khẩu?" (`/forgot-password`), dòng "Chưa có tài khoản? Đăng ký" (`/register`). |
| `/register` | Đăng ký - Việc cần làm | Ô "Email", ô "Mật khẩu" có nút mắt, nút "Đăng ký tài khoản", dòng "Đã có tài khoản? Đăng nhập" (`/login`). |
| `/forgot-password` | Quên mật khẩu - Việc cần làm | Câu hướng dẫn, ô "Email", nút "Gửi liên kết đặt lại mật khẩu", liên kết "Quay lại đăng nhập" (`/login`). |
| `/reset-password` | Đặt lại mật khẩu - Việc cần làm | Câu hướng dẫn, ô "Mật khẩu mới" và ô "Nhập lại mật khẩu mới", mỗi ô một nút mắt; nút "Đặt lại mật khẩu". |
| `/` (sidebar trái, cuối sidebar) | — | Khối tài khoản (avatar + email). Bấm khối này mở menu có mục "Đăng xuất". Escape hoặc bấm ra ngoài thì đóng menu (`app/todo-workspace.tsx`). Thanh trên không còn email và nút "Đăng xuất". |

Mọi màn trên dùng `AuthPage` (`app/auth-page.tsx`): tiêu đề `h1` trùng tên màn; lúc chờ kiểm phiên hiện "Đang tải...". Lỗi hiện dưới form với `role="alert"`, thông báo thành công với `role="status"`.

## 6. Functional Requirements — Yêu cầu chức năng

| Mã | Yêu cầu |
|----|---------|
| FR-01 | Đăng ký và đăng nhập bỏ khoảng trắng hai đầu email, giữ nguyên mật khẩu. |
| FR-02 | Đăng ký hoặc đăng nhập thiếu email hay mật khẩu thì báo lỗi và không gọi Supabase. |
| FR-03 | Đăng ký thành công và Supabase trả phiên thì chuyển về `/`. |
| FR-04 | Đăng ký thành công mà Supabase không trả phiên thì ở lại `/register` và hiện thông báo kiểm tra email. |
| FR-05 | Đăng nhập đúng thì chuyển về `/`. |
| FR-06 | Đăng ký hoặc đăng nhập lỗi thì ở lại trang và hiện câu lỗi theo mã lỗi Supabase (mục 11). |
| FR-07 | Bấm khối tài khoản ở sidebar trái thì mở menu "Đăng xuất". Bấm "Đăng xuất" thì huỷ phiên và chuyển về `/login`. Escape hoặc bấm ra ngoài đóng menu, không đăng xuất. |
| FR-08 | Gửi form quên mật khẩu với email rỗng (sau khi bỏ khoảng trắng) thì báo lỗi và không gọi Supabase. |
| FR-09 | Gửi form quên mật khẩu thì gọi `resetPasswordForEmail` với `redirectTo = <origin>/auth/confirm`. |
| FR-10 | Origin lấy từ `x-forwarded-host` hoặc `host`; giao thức lấy từ `x-forwarded-proto`, nếu không có thì `http` cho `localhost`/`127.0.0.1`, `https` cho host khác. |
| FR-11 | Supabase không báo lỗi thì hiện thông báo trung tính. |
| FR-12 | `GET /auth/confirm` có `token_hash` và `type=recovery` thì gọi `verifyOtp`; thành công thì chuyển tới `/reset-password`. |
| FR-13 | `GET /auth/confirm` thiếu `token_hash`, sai `type`, `verifyOtp` báo lỗi hoặc ném lỗi thì chuyển tới `/forgot-password?error=invalid_link`. |
| FR-14 | `/forgot-password?error=invalid_link` hiện sẵn câu lỗi liên kết không hợp lệ. |
| FR-15 | Đặt mật khẩu mới kiểm lần lượt: hai ô không rỗng, mật khẩu ≥ 6 ký tự, hai ô khớp; sai thì báo lỗi và không gọi Supabase. |
| FR-16 | Đặt mật khẩu mới khi không còn phiên thì báo phiên hết hạn và không đổi mật khẩu. |
| FR-17 | Đặt mật khẩu mới thành công thì chuyển về `/`. |
| FR-18 | Mỗi ô mật khẩu có nút mắt: mặc định ẩn, bấm thì hiện, bấm lại thì ẩn. |
| FR-19 | Nút gửi của mọi form bị vô hiệu trong lúc đang gửi. |
| FR-20 | Proxy chuyển hướng theo trạng thái đăng nhập ở mỗi request (BR-01 đến BR-05). |

## 7. Non-functional Requirements — Yêu cầu phi chức năng

* Mọi lệnh auth chạy phía server: Server Action, Route Handler, proxy. Client Supabase tạo bằng `@supabase/ssr`, phiên lưu trong cookie.
* Kiểm người dùng bằng `supabase.auth.getUser()`.
* Thiếu biến môi trường Supabase thì ném lỗi nêu tên biến còn thiếu.
* Nút mắt là `type="button"`, có `aria-label` đổi theo trạng thái và `aria-pressed`. Ô nhập, nút và liên kết có viền `:focus-visible`.
* Mọi chữ hiển thị bằng tiếng Việt.

## 8. Activity Diagram — Luồng quên mật khẩu

```mermaid
flowchart TD
    A["/login: bấm 'Quên mật khẩu?'"] --> B["/forgot-password: nhập email, gửi"]
    B --> C{"Email rỗng hoặc Supabase lỗi?"}
    C -- Có --> B1["Hiện câu lỗi, ở lại trang"]
    C -- Không --> D["Hiện thông báo trung tính; Supabase gửi email nếu email đã đăng ký"]
    D --> E["Bấm liên kết trong email: GET /auth/confirm"]
    E --> F{"token_hash có, type=recovery, verifyOtp thành công?"}
    F -- Không --> G["/forgot-password?error=invalid_link"]
    F -- Có --> H["Có phiên; chuyển tới /reset-password"]
    H --> I["Nhập và nhập lại mật khẩu mới"]
    I --> J{"Hợp lệ và updateUser thành công?"}
    J -- Không --> I1["Hiện câu lỗi, ở lại trang"]
    J -- Có --> K["Chuyển về /"]
```

## 9. Business Rules — Quy tắc nghiệp vụ

| Mã | Quy tắc |
|----|---------|
| BR-01 | Khách vào trang khách thì được vào; người đã đăng nhập vào trang khách thì bị chuyển về `/`. |
| BR-02 | Khách vào mọi đường dẫn khác (gồm `/` và `/reset-password`) thì bị chuyển về `/login`. |
| BR-03 | `/auth/confirm` luôn được đi qua, dù đã hay chưa đăng nhập. |
| BR-04 | Khi proxy chuyển hướng, chuỗi query bị bỏ. |
| BR-05 | Proxy không chạy với `_next/static`, `_next/image`, `favicon.ico` và file đuôi `svg`, `png`, `jpg`, `jpeg`, `gif`, `webp`, `ico`. |
| BR-06 | Thông báo sau khi gửi quên mật khẩu không phụ thuộc email có đăng ký hay không. |
| BR-07 | `/auth/confirm` chỉ nhận `type=recovery`; loại khác bị từ chối mà không gọi `verifyOtp`. |
| BR-08 | `/auth/confirm` bỏ qua tham số `next`; thành công luôn chuyển tới `/reset-password` cùng origin, không kèm query. |
| BR-09 | `/auth/confirm` không nhận tham số `code` (PKCE). |
| BR-10 | `/forgot-password` chỉ hiện câu lỗi cho mã trong danh sách cố định (hiện chỉ có `invalid_link`); mã khác bị bỏ qua, không in lại chuỗi từ URL. |
| BR-11 | Mật khẩu mới dài ít nhất 6 ký tự; ô mật khẩu mới có `minLength=6`. |
| BR-12 | Ô mật khẩu khi đăng ký không có kiểm độ dài phía app; độ mạnh do Supabase quyết. |

## 10. Acceptance Criteria — Tiêu chí chấp nhận

| Mã | Given — Điều kiện | When — Thao tác | Then — Kết quả mong đợi |
|----|-------------------|-----------------|-------------------------|
| AC-01 | Khách. | Đăng ký bằng email chưa đăng ký, Supabase bật xác nhận email. | Ở lại `/register`, hiện thông báo kiểm tra email. |
| AC-02 | Khách, tài khoản đã đăng ký và đã xác nhận. | Đăng nhập đúng. | Chuyển về `/`. |
| AC-03 | Khách. | Đăng nhập sai mật khẩu. | Ở lại `/login`, hiện "Email hoặc mật khẩu không đúng." |
| AC-04 | Đã đăng nhập. | Bấm khối tài khoản ở cuối sidebar, rồi bấm "Đăng xuất" trong menu. | Chuyển về `/login`; vào lại `/` thì bị chuyển về `/login`. |
| AC-05 | Khách. | Gửi quên mật khẩu với email đã đăng ký và với email chưa đăng ký. | Hai lần hiện cùng thông báo trung tính. |
| AC-06 | Có email khôi phục hợp lệ. | Bấm liên kết. | Vào `/reset-password` với phiên của tài khoản đó. |
| AC-07 | Liên kết hết hạn, sai `type` hoặc thiếu `token_hash`. | Mở liên kết khi chưa đăng nhập. | Ở `/forgot-password`, hiện câu lỗi liên kết không hợp lệ. |
| AC-08 | Đang ở `/reset-password`. | Nhập hai mật khẩu khớp, ≥ 6 ký tự. | Chuyển về `/`; mật khẩu mới dùng được để đăng nhập. |
| AC-09 | Ở `/login`, `/register` hoặc `/reset-password`. | Bấm nút mắt của một ô. | Ô đó đổi ẩn/hiện; ô khác và form không đổi. |
| AC-10 | Khách. | Vào `/`, `/reset-password`. | Bị chuyển về `/login`. |
| AC-11 | Đã đăng nhập. | Vào `/login`, `/register`, `/forgot-password`. | Bị chuyển về `/`. |

## 11. Messages — Câu chữ hiển thị

Nguyên văn từ `app/login/actions.ts`, `app/forgot-password/`, `app/reset-password/`, `app/auth-form.tsx`, `app/auth-page.tsx`.

| Nguyên văn | Màn | Khi hiển thị |
|------------|-----|--------------|
| Vui lòng nhập email và mật khẩu. | `/login`, `/register` | Thiếu email hoặc mật khẩu. |
| Email hoặc mật khẩu không đúng. | `/login`, `/register` | Supabase trả `invalid_credentials`. |
| Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn. | `/login`, `/register` | Supabase trả `email_not_confirmed`. |
| Email này đã được đăng ký. | `/login`, `/register` | Supabase trả `user_already_exists` hoặc `email_exists`. |
| Mật khẩu quá yếu. Vui lòng chọn mật khẩu dài hơn. | `/login`, `/register`, `/reset-password` | Supabase trả `weak_password`. |
| Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút. | `/login`, `/register`, `/forgot-password` | `over_request_rate_limit` hoặc `over_email_send_rate_limit`. |
| Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút. | `/reset-password` | Chỉ `over_request_rate_limit`. |
| Không thể đăng nhập. Vui lòng kiểm tra email và mật khẩu. | `/login` | Mã lỗi Supabase khác khi đăng nhập. |
| Không thể đăng ký. Vui lòng kiểm tra email và mật khẩu. | `/register` | Mã lỗi Supabase khác khi đăng ký. |
| Không thể kết nối tới máy chủ. Vui lòng thử lại. | `/login`, `/register`, `/forgot-password`, `/reset-password` | Gọi Supabase ném lỗi. |
| Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản rồi đăng nhập. | `/register` | Đăng ký thành công nhưng chưa có phiên. |
| Nhập email đã đăng ký. Chúng tôi sẽ gửi liên kết để bạn đặt mật khẩu mới. | `/forgot-password` | Luôn hiện (câu hướng dẫn). |
| Vui lòng nhập email. | `/forgot-password` | Email rỗng. |
| Nếu email này đã đăng ký, chúng tôi đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư. | `/forgot-password` | Supabase không báo lỗi. |
| Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại. | `/forgot-password` | Mã lỗi Supabase khác. |
| Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại yêu cầu. | `/forgot-password` | URL có `?error=invalid_link`. |
| Nhập mật khẩu mới cho tài khoản của bạn (ít nhất 6 ký tự). | `/reset-password` | Luôn hiện (câu hướng dẫn). |
| Vui lòng nhập mật khẩu mới và nhập lại mật khẩu. | `/reset-password` | Một trong hai ô rỗng. |
| Mật khẩu phải có ít nhất 6 ký tự. | `/reset-password` | Mật khẩu mới dưới 6 ký tự. |
| Hai mật khẩu không khớp. | `/reset-password` | Hai ô khác nhau. |
| Phiên đặt lại mật khẩu đã hết hạn. Vui lòng gửi lại yêu cầu quên mật khẩu. | `/reset-password` | Lúc gửi không còn phiên. |
| Mật khẩu mới phải khác mật khẩu hiện tại. | `/reset-password` | Supabase trả `same_password`. |
| Không thể đặt lại mật khẩu. Vui lòng thử lại. | `/reset-password` | Mã lỗi Supabase khác. |
| Hiện mật khẩu / Ẩn mật khẩu | Mọi ô mật khẩu | `aria-label` của nút mắt khi đang ẩn / đang hiện. |
| Đang tải... | Mọi màn tài khoản | Lúc chờ kiểm phiên. |

## 12. Permission Matrix — Ma trận quyền

| Đường dẫn / hành động | Khách | Người dùng đã đăng nhập |
|-----------------------|-------|--------------------------|
| `/login`, `/register`, `/forgot-password` | Được vào | Chuyển về `/` |
| `/auth/confirm` | Được vào | Được vào |
| `/reset-password` | Chuyển về `/login` | Được vào, đổi được mật khẩu |
| `/` và đường dẫn khác | Chuyển về `/login` | Được vào |
| Đăng xuất (menu khối tài khoản ở sidebar) | Không áp dụng (không thấy menu) | Được |

## 13. API cho Tester

| Loại | Tên | File | Đầu vào | Kết quả |
|------|-----|------|---------|---------|
| Server Action | `signUp` | `app/login/actions.ts` | FormData `email`, `password` | Chuyển `/`, hoặc `{ message }`, hoặc `{ error }`. |
| Server Action | `signIn` | `app/login/actions.ts` | FormData `email`, `password` | Chuyển `/`, hoặc `{ error }`. |
| Server Action | `signOut` | `app/login/actions.ts` | Không có | Chuyển `/login`. |
| Server Action | `requestPasswordReset` | `app/forgot-password/actions.ts` | FormData `email` | `{ message }` hoặc `{ error }`. |
| Server Action | `updatePassword` | `app/reset-password/actions.ts` | FormData `password`, `confirmPassword` | Chuyển `/`, hoặc `{ error }`. |
| Route Handler | `GET /auth/confirm` | `app/auth/confirm/route.ts` | Query `token_hash`, `type` | Chuyển `/reset-password` hoặc `/forgot-password?error=invalid_link`. |
| Hàm | `authRedirectTarget(pathname, isSignedIn)` | `lib/supabase/auth-routes.ts` | Đường dẫn, trạng thái đăng nhập | `"/login"`, `"/"` hoặc `null` (cho đi tiếp). |

Câu `{ error }`/`{ message }` theo mã lỗi nằm ở mục 11. Test mock tương ứng: `tests/login-actions.test.ts`, `tests/forgot-password-action.test.ts`, `tests/forgot-password-ui.test.tsx`, `tests/auth-confirm-route.test.ts`, `tests/reset-password-action.test.ts`, `tests/auth-routes.test.ts`, `tests/password-field.test.tsx`.

## 14. Test Cases — Ca kiểm thử

Chưa ca nào được chạy với Supabase thật.

| Mã | Mục đích | Tiền điều kiện và dữ liệu | Các bước | Kết quả mong đợi | Ưu tiên |
|----|----------|---------------------------|----------|------------------|---------|
| TC-01 | Đăng ký cần xác nhận email | Khách; email chưa đăng ký; Supabase bật xác nhận email | Mở `/register`, nhập email và mật khẩu, bấm "Đăng ký tài khoản" | Ở lại trang, hiện thông báo đăng ký thành công | Cao |
| TC-02 | Đăng ký vào thẳng | Khách; email chưa đăng ký; Supabase tắt xác nhận email | Đăng ký như TC-01 | Chuyển về `/` | Trung bình |
| TC-03 | Đăng nhập đúng | Khách; tài khoản đã đăng ký và đã xác nhận | Mở `/login`, nhập đúng, bấm "Đăng nhập" | Chuyển về `/`, cuối sidebar trái có khối tài khoản (avatar + email); thanh trên không có nút "Đăng xuất" | Cao |
| TC-04 | Đăng nhập sai mật khẩu | Khách; tài khoản đã đăng ký | Nhập sai mật khẩu, gửi | Hiện "Email hoặc mật khẩu không đúng." | Cao |
| TC-05 | Đăng nhập khi chưa xác nhận | Khách; tài khoản đăng ký nhưng chưa bấm email xác nhận | Đăng nhập đúng mật khẩu | Hiện câu "Email chưa được xác nhận…" | Trung bình |
| TC-06 | Đăng ký trùng email | Khách; email của tài khoản đã đăng ký | Đăng ký lại bằng email đó | Ghi lại câu hiện ra; đối chiếu mục 15 | Trung bình |
| TC-07 | Email có khoảng trắng hai đầu | Tài khoản đã đăng ký | Đăng nhập với email có dấu cách đầu và cuối | Đăng nhập được | Thấp |
| TC-08 | Đăng xuất | Đã đăng nhập | Bấm khối tài khoản ở cuối sidebar, bấm "Đăng xuất" trong menu, rồi mở `/`. Thử thêm: mở menu rồi nhấn Escape, và mở menu rồi bấm ra ngoài | Về `/login`; mở `/` lại bị chuyển về `/login`. Escape hoặc bấm ra ngoài thì menu đóng, vẫn ở `/` | Cao |
| TC-09 | Chuyển hướng khi chưa đăng nhập | Khách | Mở `/`, `/reset-password` | Cả hai chuyển về `/login` | Cao |
| TC-10 | Chuyển hướng khi đã đăng nhập | Đã đăng nhập | Mở `/login`, `/register`, `/forgot-password` | Cả ba chuyển về `/` | Cao |
| TC-11 | Proxy bỏ query | Khách | Mở `/?a=1` | Về `/login` không kèm query | Thấp |
| TC-12 | Liên kết "Quên mật khẩu?" | Khách | Ở `/login`, bấm "Quên mật khẩu?" | Mở `/forgot-password` | Trung bình |
| TC-13 | Thông báo trung tính | Khách; một email đã đăng ký, một email chưa đăng ký | Gửi quên mật khẩu lần lượt với hai email | Cùng câu "Nếu email này đã đăng ký…" | Cao |
| TC-14 | Nhận email khôi phục | Như TC-13, email đã đăng ký; Dashboard đã cấu hình | Mở hộp thư | Có email; liên kết dạng `<Site URL>/auth/confirm?token_hash=…&type=recovery` | Cao |
| TC-15 | Giới hạn tần suất | Khách | Gửi quên mật khẩu liên tục nhiều lần | Hiện "Bạn thao tác quá nhanh…" khi Supabase chặn | Thấp |
| TC-16 | Bấm liên kết hợp lệ | Có email khôi phục chưa dùng | Bấm liên kết | Vào `/reset-password` | Cao |
| TC-17 | Liên kết đã dùng hoặc hết hạn | Khách; liên kết đã dùng ở TC-16 | Mở lại liên kết | Ở `/forgot-password`, hiện câu liên kết không hợp lệ | Cao |
| TC-18 | Sai `type` | Khách | Mở `/auth/confirm?token_hash=x&type=magiclink` | Chuyển `/forgot-password?error=invalid_link` | Cao |
| TC-19 | Thiếu `token_hash` hoặc chỉ có `code` | Khách | Mở `/auth/confirm?type=recovery` và `/auth/confirm?code=x` | Cả hai chuyển `/forgot-password?error=invalid_link` | Trung bình |
| TC-20 | Bỏ qua `next` | Có email khôi phục chưa dùng | Thêm `&next=https://ngoai.example` vào liên kết, mở | Vào `/reset-password` của chính app | Cao |
| TC-21 | Mã lỗi lạ trên URL | Khách | Mở `/forgot-password?error=<b>la</b>` | Không hiện câu lỗi, không in lại chuỗi | Trung bình |
| TC-22 | Mật khẩu mới không hợp lệ | Ở `/reset-password` có phiên | Gửi lần lượt: hai ô rỗng; 5 ký tự; hai ô khác nhau | Lần lượt hiện ba câu lỗi tương ứng ở mục 11 | Cao |
| TC-23 | Đặt mật khẩu mới thành công | Ở `/reset-password` sau TC-16 | Nhập hai ô khớp, ≥ 6 ký tự, gửi; đăng xuất; đăng nhập bằng mật khẩu mới | Về `/`; đăng nhập bằng mật khẩu mới được, mật khẩu cũ bị từ chối | Cao |
| TC-24 | Trùng mật khẩu cũ | Ở `/reset-password` có phiên | Nhập mật khẩu hiện tại vào hai ô | Hiện "Mật khẩu mới phải khác mật khẩu hiện tại." | Thấp |
| TC-25 | Nút mắt | Ở `/login`, `/register`, `/reset-password` | Gõ mật khẩu, bấm nút mắt hai lần; ở `/reset-password` bấm nút của từng ô | Hiện rồi ẩn lại; form không gửi; mỗi ô đổi độc lập | Cao |
| TC-26 | Nút mắt bằng bàn phím | Ở `/login` | Tab tới nút mắt, nhấn Enter hoặc Space | Đổi ẩn/hiện; thấy viền focus; nhãn đọc màn hình đổi giữa "Hiện mật khẩu" và "Ẩn mật khẩu" | Trung bình |

## 15. Giới hạn đã biết và Câu hỏi mở

### 15.1. Giới hạn

* Chưa ai chạy app với Supabase thật hay mở app trong trình duyệt. Mọi kết luận dựa trên test mock và đọc code.
* Luồng email chỉ chạy khi Supabase Dashboard đã đặt Site URL, Redirect URL `<origin>/auth/confirm` và mẫu "Reset Password" dạng `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` (README). Chưa kiểm với project thật.
* Theo README, mẫu email mặc định `{{ .ConfirmationURL }}` sẽ dẫn về `/forgot-password?error=invalid_link`. Chưa kiểm.
* Liên kết khôi phục tạo phiên đầy đủ: người bấm liên kết vào được `/` mà không cần đặt mật khẩu mới.
* Người đã đăng nhập vào `/reset-password` đổi được mật khẩu mà không cần mật khẩu cũ.
* Người đã đăng nhập mở liên kết hỏng: `/auth/confirm` chuyển tới `/forgot-password?error=invalid_link`, rồi proxy chuyển về `/`, nên không thấy câu lỗi. Suy từ code, chưa có test.
* `SignedInOnly` trong `app/auth-page.tsx` chuyển khách tới `/forgot-password`, nhưng proxy đã chuyển khách tới `/login` trước nên nhánh này không tới được qua request thường.
* `signOut` không bắt lỗi; khi Supabase lỗi thì không có câu báo tiếng Việt. Chưa kiểm hành vi thật.
* App không có route xử lý liên kết xác nhận email đăng ký; liên kết đó dẫn về đâu do Supabase quyết. Chưa kiểm.
* Khi bật xác nhận email, Supabase có thể không báo lỗi lúc đăng ký trùng email; khi đó app hiện câu đăng ký thành công thay vì "Email này đã được đăng ký." Chưa kiểm (TC-06).

### 15.2. Tài liệu cũ khác code

* `tasks/TASK-002/request.md` AC3 ghi biến `NEXT_PUBLIC_SUPABASE_ANON_KEY`; code dùng `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
* `tasks/TASK-002/request.md` AC6 ghi `/login` gồm cả đăng ký; code có trang `/register` riêng.
* `tasks/TASK-002/request.md` cấm làm quên mật khẩu; code đã có (gộp vào TASK-003 theo `tasks/TASK-003/report.md`).
* README ghi "`/reset-password` … Chưa có phiên thì bị chuyển đi" mà không nêu đích; code chuyển tới `/login`.

### 15.3. Câu hỏi mở

* Có cần giới hạn `/reset-password` chỉ cho phiên tạo từ liên kết khôi phục không?
* Người đã đăng nhập mở liên kết hỏng có cần thấy câu lỗi không?
* Có cần câu báo lỗi khi đăng xuất thất bại không?

## 16. Change Log — Lịch sử thay đổi

| Phiên bản | Ngày | Người cập nhật | Nội dung |
|-----------|------|----------------|----------|
| 1.0 | 27/11/2026, Asia/Saigon. | Claude. | Đặc tả SRS-AUTH theo code nhánh `task/TASK-003` (gốc `f5c694e`, chưa commit): 20 FR, 12 BR, 11 AC, 26 TC. |
| 1.1 | 02/12/2026, Asia/Saigon. | Claude. | Đăng xuất chuyển từ thanh trên sang menu của khối tài khoản (avatar + email) ở cuối sidebar trái; thanh trên bỏ email và "Đăng xuất". Cập nhật mục 5, FR-07, AC-04, mục 12, TC-03, TC-08. |
