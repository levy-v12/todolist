# 18 New Request — Workspace Cá nhân: Riêng tư, chuyển việc ra dự án và Trang chủ Cá nhân

| Trường | Giá trị |
|--------|---------|
| Feature | Workspace Cá nhân: Riêng tư, chuyển việc ra dự án và Trang chủ Cá nhân. |
| ID     | NR-WORKSPACE-PERSONAL |
| Date   | 20/11/2026, múi giờ Asia/Saigon. |
| Status | Đã gộp `dev`, có trong bản chạy Test; chưa lên preprod và production. |
| Version | 1.0     |
| Module | Quản lý công việc / Workspace Cá nhân / Việc của tôi / Tuỳ chỉnh trang chủ. |
| Written by | Codex. Người đọc chính là BA và Tester. |

Backend nằm trong repo hrm-api, gồm phần HRM và module `src/Workflow/`, đã gộp qua MR !4954 ngày 30/10/2026 (giờ Việt Nam), merge commit `89d5c9a76`. Web nằm trong repo web (gopany-operation-fe-v2), đã gộp qua MR !3347 ngày 06/11/2026 (giờ Việt Nam), merge commit `05724a7fa`. Cả hai merge commit đã có trong nhánh build dev `v2.2`, là nhánh chạy Test; chưa có trong nhánh preprod hoặc production nào. Commit đã đọc là `ff2200e21` (hrm-api) và `8b68d826c` (web).

Migration workspace Cá nhân đã chạy trên Test ngày 31/10/2026 khi cắt chuyển ticket hỗ trợ, theo [14 DevOps — Kinh nghiệm cắt chuyển trên Test](https://docs.gopany.tech/doc/14-devops-trien-khai-ticket-ho-tro-khach-hang-Y8ShF1SlMu). Chưa kiểm lại Test tại mốc 20/11/2026. Trạng thái có code và migration không thay cho kết quả nghiệm thu đầu cuối.

Đọc cùng [19 Dev — Kiến trúc Workspace Cá nhân](https://docs.gopany.tech/doc/19-dev-kien-truc-workspace-ca-nhan-JSLCCdNOp0) và [20 DevOps — Triển khai Workspace Cá nhân](https://docs.gopany.tech/doc/20-devops-trien-khai-workspace-ca-nhan-P65CHMlE0j).

| Nguồn | Phạm vi đối chiếu |
|-------|-------------------|
| Backend | [Workspace và tuỳ chỉnh phía HRM](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Core/Components/PersonalWorkspace/), [nghiệp vụ Riêng tư và chuyển việc](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/PersonalWorkspace/), [README tính năng](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/docs/PersonalWorkspace/README.md). |
| Web   | [Tính năng Workspace Cá nhân](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/), [Việc của tôi](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/my-task/), [câu chữ tiếng Việt](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/messages/vn/personal-workspace/personal-workspace.json). |
| Plan và báo cáo | `plans/261029-0509-workspace-ca-nhan-buoc-1/plan.md`, ba file `phase-*.md` và `reports/phase-01-hrm-api.md`, `reports/phase-02-workflow-api.md`, `reports/phase-03-app.md` cùng thư mục. |
| Bối cảnh và kết quả gộp | `plans/reports/analysis-261029-0416-workspace-ca-nhan.md`; `plans/261029-0601-gop-workflow-api-vao-hrm-api/reports/phase-02-ket-qua.md`, mục 6 và kết quả test. |

Code là nguồn đúng khi khác plan. Bản `MoveApproverResolver` được dùng là bản hiện tại trên `dev`, sau commit OKR `8c6f89152`; không dùng quy tắc cũ chỉ tìm trưởng phòng cấp trên. Các điểm lệch và quyết định còn thiếu nằm ở mục 15.

## 1. Business Context & Objectives — Bối cảnh và mục tiêu

Người dùng cần giữ việc, ghi chú và mục tiêu riêng thuộc về mình, đồng thời có cách đưa một việc riêng vào dự án công ty theo tuyến duyệt. Workspace Cá nhân tạo một lối vào riêng cho các nhu cầu này; thứ tự ưu tiên và tuỳ chỉnh không làm thay đổi cách đồng nghiệp tổ chức công việc.

BA dùng tài liệu để chốt phạm vi, tuyến duyệt và các khác biệt giao diện/API. Tester dùng để chuẩn bị vai trò, dữ liệu và kiểm riêng từng trạng thái; không coi tài khoản quản trị là đại diện cho mọi quyền.

| Thuật ngữ | Ý nghĩa |
|-----------|---------|
| Workspace Cá nhân | Một bản ghi công ty loại `personal`, thuộc duy nhất một tài khoản. Tên hiển thị là **Cá nhân**. |
| Riêng tư  | Việc riêng (`task`), ghi chú (`note`) và mục tiêu cá nhân (`goal`) thuộc tài khoản, dùng chung khi đổi workspace; không phải dữ liệu của công ty đang mở. |
| Workspace đang mở | Ngữ cảnh công ty của request, thường truyền qua `x-company-id`. Các truy vấn My Task ở bước 1 chỉ lấy việc trong ngữ cảnh này. |
| Người gửi | Chủ việc riêng đề nghị chuyển việc vào dự án công ty đích. |
| Người duyệt | Trưởng phòng ban của người gửi tại công ty đích; nếu người gửi là trưởng phòng thì tìm trưởng node cấp trên gần nhất có trưởng khác người gửi. |
| Bản chụp lúc gửi | Tiêu đề, nội dung, hạn và tiến độ ghi nhận khi gửi yêu cầu; sửa mục riêng sau đó không sửa bản chụp. |
| Giữ một bản sao | Giữ mục nguồn trong Riêng tư sau khi tạo tác vụ công ty. Đây không phải liên kết đồng bộ hai chiều. |
| Ưu tiên của tôi | Chế độ xem thứ tự tác vụ do người dùng tự xếp trong một công ty, độc lập thứ tự bảng dự án. |

## 2. Scope of Work — Phạm vi

**Trong phạm vi:** tạo/lấy workspace Cá nhân; chặn người ngoài; Trang chủ Cá nhân; ba loại mục Riêng tư và chia sẻ cho từng người; chuyển việc riêng có duyệt hoặc tự xác nhận; thứ tự **Ưu tiên của tôi**; lưu tuỳ chỉnh theo tài khoản. Hành vi giao diện và các phần mới lưu cấu hình được phân biệt tại mục 5.

**Không làm trong bước 1**, theo plan:

* Không gom việc qua nhiều workspace; đây là phạm vi bước 2.
* Không kết nối lịch Google, Outlook hoặc Apple.
* Không làm gói Cá nhân, Plus, giá, thanh toán hoặc đếm lượt Goni.
* Không cho Goni đọc Riêng tư và không gửi bản tin sáng; chỉ lưu lựa chọn bản tin trong tuỳ chỉnh.
* Không chuyển ghi chú thành tài liệu hoặc mục tiêu cá nhân thành mục tiêu công ty. Chỉ việc riêng được chuyển vào dự án; ghi chú và mục tiêu cá nhân chia sẻ cho từng người được.
* Không làm app mobile.

## 3. Actors — Vai trò

| Vai trò | Trách nhiệm và giới hạn |
|---------|-------------------------|
| Chủ workspace Cá nhân | Vào workspace của mình, quản lý mục riêng, chia sẻ và lưu cấu hình của mình. |
| Người được chia sẻ | Đọc đúng mục được chia sẻ qua danh sách dành cho mình; không nhờ đó mà vào workspace Cá nhân của chủ mục. |
| Người duyệt | Đọc yêu cầu được phân cho mình và quyết định duyệt hoặc từ chối; không có quyền đọc toàn bộ Riêng tư của người gửi. |
| Người gửi | Chọn công ty/dự án, gửi, rút yêu cầu đang chờ hoặc tự xác nhận khi không có người duyệt. |
| Thành viên khác của công ty đích | Chỉ đọc tác vụ đã tạo theo quyền dự án/tác vụ hiện có; không tự có quyền xem mục nguồn hoặc duyệt. |
| Người dùng khác bất kỳ | Không xem mục riêng hoặc yêu cầu chuyển khi không có quan hệ được cấp. |
| Quản trị viên công ty đích | Nhận thông báo tự xác nhận nếu đủ điều kiện nhận; không vì vai trò quản trị công ty mà được vào Riêng tư của người khác. |

## 4. Preconditions — Điều kiện

* Có tài khoản đăng nhập hợp lệ; chuẩn bị các phiên riêng cho chủ mục, người được chia sẻ, người duyệt, thành viên khác và người ngoài.
* Chuẩn bị công ty và dự án thử có quyền tạo tác vụ cho người gửi, cùng dữ liệu tổ chức hợp lệ: nhân viên trong phòng, trưởng phòng, trưởng khối/ban phía trên, node chưa có trưởng và trường hợp không có người duyệt.
* Dữ liệu nhân sự HRM và workflow phải nối đúng tài khoản và mã người dùng. API workflow cần dòng nhân viên đang hoạt động trong ngữ cảnh được chọn; tạo được workspace không tự chứng minh đồng bộ nhân viên và quyền My Task đã dùng được.
* Chuẩn bị mục riêng có/không có hạn, tiến độ 0/100, mục chia sẻ/không chia sẻ, yêu cầu ở từng trạng thái và tác vụ ở ít nhất hai công ty. Dùng dữ liệu thử, ghi bằng vai trò thay cho thông tin cá nhân.
* Trước nghiệm thu môi trường, đối chiếu phiên bản, migration và thông báo theo [20 DevOps](https://docs.gopany.tech/doc/20-devops-trien-khai-workspace-ca-nhan-P65CHMlE0j). Các ca dưới đây là ca cần chạy, không phải biên bản đã đạt trên Test.

## 5. User Interface — Giao diện và luồng thao tác

### 5.1. Bộ chuyển workspace và điều hướng

**Cá nhân** có nhãn **Luôn có**, nằm trước các công ty trong bộ chuyển và trang chọn workspace. Lần gọi `GET /me/personal-workspace` đầu tiên mới tạo bản ghi; những lần sau trả lại cùng workspace. Chọn workspace dùng cơ chế chuyển hiện có. Cá nhân không chiếm phím tắt số của công ty và không được tính như một công ty thường khi xét quyền tạo workspace công ty.

Sidebar của workspace Cá nhân có **Trang chủ**, **Việc của tôi**, **Riêng tư**, **Tuỳ chỉnh**. Trang `/` chỉ dựng Trang chủ Cá nhân khi đang ở workspace Cá nhân; ở công ty thường vẫn là Tổng quan. Trang `/personal/private` giữ loại mục và mục đang mở bằng `tab` và `item` trên URL; `/personal/customize` là trang tuỳ chỉnh.

Nguồn: [workspace](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/workspace/), [menu](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/menu/hooks/use-nav-items.ts), [trang chủ](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/app/%28protected%29/page.tsx).

### 5.2. Trang chủ Cá nhân

Đầu trang có lời chào, tóm tắt việc cần xử lý, lối vào tuỳ chỉnh và ô **Ghi nhanh việc riêng**. Lưu nhanh tạo việc riêng, chưa suy diễn hạn từ câu chữ. Khối My Task chỉ dùng việc trong workspace đang mở; không lấy tác vụ của tất cả công ty mà người dùng tham gia.

| Khối | Nội dung và điều kiện |
|------|-----------------------|
| **Cần làm sớm** | Luôn ở đầu và không tắt được. Gom việc quá hạn, hôm nay và trong cửa sổ 1–3 ngày, cộng việc riêng có hạn chưa xong; nhóm Riêng tư trước, sau đó theo dự án. **Đánh dấu xong** đặt việc riêng về tiến độ 100 hoặc gọi đóng tác vụ theo quyền hiện có. |
| **Chờ bạn xác nhận** | Gồm yêu cầu chuyển đang chờ mình duyệt và mục My Task cần hành động. Yêu cầu chuyển có **Duyệt chuyển** và **Từ chối**; từ chối mở hộp nhập lý do. |
| **Sắp tới** | Việc có hạn sau cửa sổ **Cần làm sớm**, gồm nguồn My Task và việc riêng; không phải lịch ngoài. |
| **Tuần này của tôi** | Số việc đã xong từ thứ Hai và tình hình việc từ summary My Task của workspace đang mở. |
| **Lịch hôm nay** | Mốc bắt đầu và hạn của tác vụ trong ngày từ agenda My Task. |
| **Chấm công** | Chỉ tải và hiện khi có quyền chấm công phù hợp tại workspace đang mở. |
| **Đã ghim** | Hiện ghim đã lưu; loại `project` có đường mở dự án, loại khác chỉ hiện tên. |
| **Có gì mới** | Hoạt động trên tác vụ mà người dùng có vai trò, trong phạm vi My Task hiện tại. |

**Tôi phụ trách** và **Tài liệu gần đây** có định danh trong cấu hình nhưng chưa dựng khối hoặc lựa chọn trên màn tuỳ chỉnh do chưa có API tương ứng. Khi không có quyền xem My Task, Trang chủ vẫn có thể hiển thị việc riêng; không coi phần My Task rỗng là đã gom hết việc công ty.

Nguồn: [các khối Trang chủ](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/components/home/), [các hook dữ liệu](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/hooks/), [logic phân nhóm hạn](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/utils/soon-tasks.ts).

### 5.3. Riêng tư và chia sẻ

Ba tab là **Việc riêng**, **Ghi chú**, **Mục tiêu cá nhân**. Người dùng tạo mục, sửa tiêu đề/nội dung rồi **Lưu thay đổi**, hoặc **Xoá mục** qua hộp xác nhận. Việc riêng có hạn và dấu **Đã xong**; mục tiêu cá nhân có **Hoàn thành trước** và **Tiến độ (%)**. Ghi chú không có các ô hạn/tiến độ như hai loại còn lại.

Hộp **Chia sẻ mục này** chọn công ty để tải người dùng, tìm và chọn từng người rồi **Áp dụng**. Thao tác này mới cập nhật bản đang sửa; cần bấm **Lưu thay đổi** để gửi danh sách chia sẻ lên API. Người nhận thấy mục trong **Được chia sẻ với bạn**, mở tiêu đề/nội dung chỉ đọc. Không có công ty để chọn thì giao diện không có danh sách người chia sẻ. Gỡ người khỏi lựa chọn rồi lưu sẽ thu hồi quyền đọc mục qua danh sách chia sẻ.

Màn sửa không tự lưu hoặc cảnh báo mất thay đổi khi chuyển mục/tab. Khi có yêu cầu chờ, web khoá nút xoá; API xoá trực tiếp vẫn cho chủ mục xoá mềm và rút yêu cầu đang chờ.

Chuỗi gợi ý chia sẻ hiện viết "xem và bình luận được", nhưng màn và API tính năng chưa có bình luận. Hành vi nghiệm thu hiện tại là chỉ đọc; điểm lệch cần BA chốt ở mục 15.

### 5.4. Chuyển việc riêng ra dự án


1. Chủ việc riêng mở **Chuyển ra ngoài**, chọn công ty và dự án đích; chọn hoặc bỏ **Giữ một bản sao trong Riêng tư**.
2. Hệ thống xác định người duyệt trong công ty đích. Có người duyệt thì hiện **Gửi quản lý duyệt**. Không có thì hiện **Chưa có quản lý**, ô tự xác nhận và **Tự xác nhận và chuyển**. Lỗi tải lần đầu khi chưa có kết quả lưu tạm không cho gửi. Nếu tải lại lỗi sau khi đã có kết quả lưu tạm, nút gửi vẫn có thể dựa trên kết quả cũ; backend xác định lại người duyệt khi nhận yêu cầu.
3. Gửi duyệt thành công tạo yêu cầu `pending`. Mục vẫn ở Riêng tư, có nhãn **Chờ duyệt**, các bước xử lý và **Rút lại yêu cầu**. Chủ mục vẫn sửa được; người duyệt sẽ quyết định trên bản chụp lúc gửi.
4. Người gửi rút yêu cầu đang chờ thì trạng thái là `withdrawn`, mục ở lại Riêng tư. Người duyệt từ chối phải nhập lý do; trạng thái là `rejected`, người gửi thấy lý do và có thể gửi lại.
5. Người duyệt chấp thuận thì tạo tác vụ trong dự án và trạng thái là `approved`. Không có người duyệt mà đã xác nhận thì tạo ngay, trạng thái là `self_confirmed`, không qua hàng chờ.
6. Nếu giữ bản sao, mục nguồn vẫn ở Riêng tư; nếu không, mục nguồn bị đánh dấu đã chuyển và ẩn khỏi danh sách. Tác vụ mới tuân quyền của dự án đích, có mã tác vụ và ghi hoạt động chuyển từ Cá nhân.

Không cho gửi thêm yêu cầu khi mục đang `pending`. Ghi chú và mục tiêu cá nhân không có luồng chuyển này. Thông báo gửi cho người duyệt khi có yêu cầu, cho người gửi khi duyệt/từ chối, cho quản trị viên công ty đủ điều kiện khi tự xác nhận; rút lại không có thông báo riêng trong luồng hiện tại.

Nguồn mục 5.3–5.4: [giao diện Riêng tư](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/components/private/), [nghiệp vụ chuyển](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/PersonalWorkspace/), [thông báo](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/PersonalWorkspace/PersonalMoveNotifier.php).

### 5.5. Việc của tôi — Ưu tiên của tôi

Chọn **Ưu tiên của tôi** tại `/my-task?view=order`, dùng **Đưa lên** và **Đưa xuống** để đổi vị trí; code hiện chưa có kéo thả bằng chuột. Mỗi thay đổi được lưu cho người dùng trong công ty đang mở. Việc chưa có vị trí đã lưu nối cuối theo thứ tự mặc định. **Xếp lại theo hạn** xoá thứ tự tự xếp.

Chế độ này không có bộ lọc như các chế độ cũ. Web lấy mọi quan hệ My Task (`relation=all`), dùng trạng thái mở mặc định của API và không trộn việc riêng. Web tải nhiều trang trước khi cho đổi thứ tự; nếu chưa tải đủ thì khoá thao tác để tránh ghi đè mất vị trí của phần chưa tải. Thứ tự này không thay đổi bảng dự án hoặc thứ tự của người khác.

Nguồn: [giao diện thứ tự](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/my-task/components/my-task-order-view.tsx), [hook thứ tự](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/my-task/hooks/use-my-task-manual-order.ts).

### 5.6. Tuỳ chỉnh trang chủ

Người dùng bật/tắt khối, dùng nút lên/xuống, xem trước, **Khôi phục mặc định**, rồi **Lưu thay đổi**. **Cần làm sớm** cố định ở đầu. Khôi phục mặc định thay đổi bản đang sửa; cần lưu để áp dụng bền vững. Trên màn rộng, khối công việc và khối tham khảo nằm hai cột cố định; đổi thứ tự không chuyển khối sang cột khác. Màn hẹp xếp nhóm công việc trước, nhóm tham khảo sau, giữ thứ tự trong từng nhóm.

| Cấu hình | Giá trị và hành vi hiện tại |
|----------|-----------------------------|
| Thứ tự khối | Mặc định `review, upcoming, own, attendance, week, agenda, pins, docs, feed`; danh sách tắt rỗng. Hai khối `own`, `docs` chưa hiện trên web. |
| Trang mở đầu | `home`, `tasks`, `last`; mặc định `home`. Chỉ lưu, chưa tự chuyển tới trang đã chọn khi mở Gopany. |
| Cửa sổ sắp đến hạn | 1, 2 hoặc 3 ngày; mặc định 1. Dùng để phân nhóm việc trên Trang chủ. |
| Bản tin sáng | Mặc định bật, 08:00, T2–T6. Chỉ lưu, chưa gửi bản tin. |
| Giờ tập trung | Mặc định tắt, 09:00–11:00. Chỉ lưu, chưa giữ hoặc trì hoãn thông báo. |
| Ghim     | Tối đa 10 mục; mặc định rỗng. Màn tuỳ chỉnh hiện chỉ cho bỏ ghim, chưa có nút thêm ghim trong phạm vi này. |

Cấu hình thuộc tài khoản và đọc lại được khi đổi workspace. Điều này không có nghĩa Tổng quan công ty đã được thay bằng bố cục Trang chủ Cá nhân. Khi tải cấu hình lỗi, màn Tuỳ chỉnh không cho sửa để tránh ghi đè cấu hình đang lưu bằng mặc định; riêng Trang chủ vẫn có thể dùng cấu hình mặc định để hiển thị.

Nguồn: [giao diện tuỳ chỉnh](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/components/customize/), [mặc định và tập giá trị](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Core/Components/UserHomePrefs/Shared/HomePrefs.php), [validation](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/UserHomePrefs/SaveHomePrefsValidation.php).

## 6. Functional Requirements — Yêu cầu chức năng

| Mã  | Yêu cầu |
|-----|---------|
| FR-01 | Hệ thống tạo workspace Cá nhân ở lần gọi đầu và trả lại cùng workspace khi gọi lại. |
| FR-02 | Bộ chuyển hiển thị Cá nhân riêng với công ty thường; chỉ chủ sở hữu vào được workspace đó. |
| FR-03 | Trang chủ Cá nhân hiển thị các khối có dữ liệu/API và đủ quyền trong phạm vi workspace đang mở. |
| FR-04 | Cần làm sớm luôn bật, gộp việc có hạn chưa xong theo cửa sổ đã chọn và cho đánh dấu xong theo quyền. |
| FR-05 | Người dùng thêm nhanh một việc vào Riêng tư từ Trang chủ. |
| FR-06 | Chủ mục tạo, sửa, xoá việc riêng, ghi chú và mục tiêu cá nhân; dữ liệu không đổi chủ khi chuyển workspace. |
| FR-07 | Chủ mục đặt hạn và tiến độ theo loại mục; việc riêng có thể đánh dấu xong hoặc mở lại. |
| FR-08 | Chủ mục chia sẻ và thu hồi chia sẻ theo từng người; người nhận chỉ đọc mục được chia sẻ. |
| FR-09 | Chủ việc riêng chọn công ty/dự án đích và nhận kết quả xác định người duyệt. |
| FR-10 | Khi có người duyệt, hệ thống tạo yêu cầu chờ và giữ bản chụp lúc gửi. |
| FR-11 | Người gửi rút lại yêu cầu đang chờ; hệ thống chặn gửi lần hai khi vẫn còn yêu cầu chờ. |
| FR-12 | Người duyệt được chỉ định duyệt hoặc từ chối kèm lý do; người không liên quan không xử lý được. |
| FR-13 | Không có người duyệt thì người gửi phải tự xác nhận trước khi tạo tác vụ ngay. |
| FR-14 | Duyệt hoặc tự xác nhận tạo tác vụ bằng luồng tạo hiện có, giữ nguồn gốc trong hoạt động và trả mã tác vụ. |
| FR-15 | Lựa chọn giữ bản sao quyết định việc giữ hay ẩn mục nguồn sau chuyển; không đồng bộ các lần sửa tiếp theo. |
| FR-16 | Hệ thống phát thông báo yêu cầu, duyệt, từ chối và tự xác nhận tới đúng nhóm nhận. |
| FR-17 | Ưu tiên của tôi cho đổi vị trí bằng nút lên/xuống, lưu theo người dùng và công ty; việc mới chưa xếp nối cuối. |
| FR-18 | Xếp lại theo hạn xoá thứ tự tự xếp; chế độ xem cũ của My Task giữ hành vi hiện có. |
| FR-19 | Tuỳ chỉnh lưu thứ tự/bật tắt khối và cửa sổ hạn theo tài khoản; Cần làm sớm không tắt được. |
| FR-20 | Tuỳ chỉnh lưu trang mở đầu, bản tin sáng và giờ tập trung, đồng thời ghi rõ các hành vi tự động chưa chạy. |
| FR-21 | Tuỳ chỉnh lưu tối đa 10 ghim và cho bỏ ghim hiện có; dữ liệu sai bị từ chối, giữ cấu hình đã lưu trước đó. |

## 7. Non-functional Requirements — Yêu cầu phi chức năng

* Cách ly dữ liệu phải được kiểm ở API, không chỉ qua việc ẩn nút; quyền chia sẻ và quyền duyệt không cấp quyền vào workspace Cá nhân của người khác.
* Gọi lại tạo workspace không tạo bản thứ hai. Yêu cầu chuyển có khoá và ràng buộc chỉ một yêu cầu chờ trên mỗi mục; cần kiểm riêng tranh chấp đồng thời trên môi trường phù hợp.
* Không trộn thứ tự tác vụ giữa người dùng/công ty, hoặc tuỳ chỉnh giữa hai tài khoản. Không làm thay đổi các chế độ My Task cũ khi không dùng sắp xếp thủ công.
* Lỗi thao tác ghi phải được thông báo; không ghi đè cấu hình khi chưa tải được bản đang lưu. Một số khối đọc như chia sẻ, chấm công hoặc tuần có thể bị ẩn khi lỗi; cần kiểm riêng trạng thái lỗi thay vì coi là dữ liệu rỗng. Lỗi giao thông báo không huỷ kết quả chuyển đã hoàn tất.
* Chưa có ngưỡng thời gian đáp ứng hoặc tải đồng thời được xác nhận cho tính năng; BA và Tester chốt ở mục 15, không mặc định đã đạt một SLA.

## 8. Activity Diagram — Luồng chuyển việc

```mermaid
flowchart TD
    A["Chủ mục chọn một việc riêng"] --> B["Chọn công ty, dự án và giữ bản sao"]
    B --> C{"Quyền và dữ liệu hợp lệ?"}
    C -->|"Không"| E["Báo lỗi, chưa tạo tác vụ"]
    C -->|"Có"| D{"Đang có yêu cầu chờ?"}
    D -->|"Có"| F["409, giữ yêu cầu hiện tại"]
    D -->|"Không"| G{"Có người duyệt?"}
    G -->|"Có"| H["Lưu bản chụp và pending; báo người duyệt"]
    H --> I{"Hành động khi còn pending"}
    I -->|"Người gửi rút"| J["withdrawn; mục ở lại Riêng tư"]
    I -->|"Người duyệt từ chối, có lý do"| K["rejected; mục ở lại, báo người gửi"]
    I -->|"Người duyệt chấp thuận"| L["Kiểm lại quyền tạo; tạo tác vụ từ bản chụp"]
    G -->|"Không"| M{"confirm = true?"}
    M -->|"Không"| N["422, chưa chuyển"]
    M -->|"Có"| O["Tạo tác vụ; self_confirmed; ghi hoạt động"]
    L --> P["approved; báo người gửi"]
    O --> Q["Báo quản trị viên đủ điều kiện"]
    P --> R{"Giữ một bản sao?"}
    Q --> R
    R -->|"Có"| S["Giữ mục nguồn trong Riêng tư"]
    R -->|"Không"| T["Đánh dấu đã chuyển, ẩn mục nguồn"]
```

Lỗi quyền hoặc dữ liệu tại bước tạo tác vụ không được coi là đã duyệt thành công. Xoá mục nguồn khi đang chờ cũng rút yêu cầu đang mở.

## 9. Business Rules — Quy tắc nghiệp vụ

| Mã  | Quy tắc |
|-----|---------|
| BR-01 | Workspace Cá nhân thuộc tài khoản, tạo theo nhu cầu ở lần gọi đầu; `ownerUserId` là id tài khoản HRM, không phải mã nhân viên trong từng công ty. |
| BR-02 | Chỉ tài khoản chủ sở hữu truy cập workspace Cá nhân qua guard HRM, kể cả khi người khác có dòng thành viên trong workspace đó. Chia sẻ mục không làm thay đổi điều kiện này. |
| BR-03 | API danh sách công ty có thể trả cả `type=personal`; web lọc Cá nhân ra khỏi danh sách công ty thường và hiển thị riêng. Sở hữu Cá nhân không tính là đã quản trị một công ty thường khi xét tạo công ty. |
| BR-04 | Riêng tư thuộc tài khoản workflow, không theo công ty đang mở. Mục được chia sẻ chỉ xuất hiện cho tài khoản có mã người dùng HRM trong danh sách chia sẻ. |
| BR-05 | Mỗi mục có loại cố định sau tạo. Chủ sở hữu mới được sửa/xoá; người nhận chia sẻ chỉ đọc. Mục đã xoá hoặc chuyển không giữ bản sao không còn trong danh sách mục đang dùng. |
| BR-06 | Chỉ `task` được chuyển. Người gửi phải thuộc công ty đích và có quyền tạo tác vụ tại dự án đích; có tên dự án trong ô chọn không thay thế kiểm quyền backend. |
| BR-07 | Người duyệt được tìm từ chức vụ của người gửi tại công ty đích, ưu tiên chức vụ chính, rồi phòng ban DEPARTMENT gần nhất, kể cả node hiện tại. Trưởng phòng phải còn đủ điều kiện hoạt động. |
| BR-08 | Nếu người được tìm là chính người gửi, tìm trưởng khác người gửi ở node tổ tiên gần nhất có trưởng, không giới hạn loại node. Node cấp trên chưa có trưởng thì tiếp tục đi lên. |
| BR-09 | Không có phòng/trưởng phù hợp, không có nhân viên workflow hoạt động tương ứng, hoặc lỗi đọc cơ cấu thì resolver trả không có người duyệt. Trường hợp lỗi có ghi cảnh báo; hiện vẫn đi nhánh tự xác nhận. Không tự leo lên cấp trên chỉ vì phòng không có trưởng. |
| BR-10 | Có người duyệt thì gửi tạo `pending`, kể cả client gửi `confirm=true`. Không có người duyệt thì bắt buộc xác nhận, tạo ngay `self_confirmed`. |
| BR-11 | Mỗi mục có tối đa một yêu cầu `pending`; gửi tiếp bị 409 khi các kiểm quyền trước đó đã đạt. Chỉ yêu cầu đang chờ được duyệt, từ chối hoặc rút; đúng vai trò và payload hợp lệ nhưng xử lý yêu cầu đã kết thúc thì bị 409. |
| BR-12 | Người duyệt đã lưu trong yêu cầu mới được duyệt/từ chối; người gửi mới được rút. Người không liên quan không xem/điều khiển yêu cầu; vai trò quản trị công ty không thay thế người duyệt. |
| BR-13 | Sửa mục trong lúc chờ không thay bản chụp. Tác vụ lấy tiêu đề, nội dung và ngày hạn của bản chụp, không lấy bản sửa mới nhất; hạn có giờ được chuyển thành ngày. |
| BR-14 | Tác vụ được tạo bằng quyền của người gửi; người tạo, người thực hiện và người giao đều là người gửi. Có sự kiện `TASK_MOVED_FROM_PERSONAL`; tự xác nhận có ghi chú lý do không qua quản lý. |
| BR-15 | Từ chối phải có lý do; mục ở lại Riêng tư và được gửi lại. Rút lại giữ mục. Xoá mục là xoá mềm và đồng thời rút yêu cầu đang chờ. |
| BR-16 | `keepCopy=true` giữ mục nguồn; `false` đánh dấu đã chuyển trong dữ liệu nội bộ và ẩn mục khỏi danh sách của chủ/người nhận chia sẻ. Không mang lịch sử sửa riêng tư thành lịch sử tác vụ công ty; không có luồng chuyển tác vụ công ty ngược lại Riêng tư. |
| BR-17 | Gửi yêu cầu báo người duyệt; duyệt/từ chối báo người gửi; tự xác nhận báo quản trị viên hoạt động của công ty đích, loại chính người gửi. Thông báo chuyển trỏ tới dự án. Lỗi gửi thông báo được ghi log, không đảo kết quả đã lưu. |
| BR-18 | Trang chủ không gom tác vụ xuyên công ty. Việc riêng chưa xong có hạn được gộp vào nhóm phù hợp; mốc sắp đến hạn lấy theo `dueWindowDays`. Khối Cần làm sớm luôn bật. |
| BR-19 | Thứ tự My Task lưu riêng theo người dùng và công ty; ghi đè danh sách vị trí, chỉ giữ tác vụ thuộc phạm vi My Task được phép. Tác vụ chưa xếp nối sau nhóm đã xếp. |
| BR-20 | Xếp lại theo hạn gửi danh sách thứ tự rỗng. Sắp xếp thủ công không đổi thứ tự dự án; nhánh My Task `state=done` vẫn dùng thứ tự hoàn thành hiện có. |
| BR-21 | Home-prefs lưu theo tài khoản, thay thế cả cấu hình hợp lệ; đọc trước khi lưu lần đầu trả mặc định mà không tạo dữ liệu lưu. Lần lưu sai không thay cấu hình cũ. |
| BR-22 | Id khối hợp lệ là `review, upcoming, own, attendance, week, agenda, pins, docs, feed`; mỗi mảng order/off không có phần tử trùng. Không bắt buộc order đủ mọi khối; `soon` không được gửi vào hai mảng. |
| BR-23 | `start` chỉ nhận `home, tasks, last`; `dueWindowDays` chỉ nhận 1, 2, 3; giờ phải đúng `HH:mm`; ngày bản tin chỉ nhận T2–T7, CN và không trùng. |
| BR-24 | Tối đa 10 ghim; mỗi ghim có type tối đa 30 ký tự, id là số nguyên hoặc chuỗi không rỗng tối đa 100 ký tự, title tối đa 200 ký tự. API chưa kiểm quyền/đối tượng đích của ghim ở bước lưu. |
| BR-25 | Web yêu cầu bản tin đang bật phải chọn ngày, và giờ tập trung bắt đầu trước giờ kết thúc khi bật. Backend hiện chỉ kiểm kiểu/định dạng các trường này, chưa có hai điều kiện liên trường tương ứng. |
| BR-26 | `start`, `brief`, `focus` hiện chỉ là cấu hình lưu; không tự điều hướng lúc mở app, không gửi bản tin và không giữ thông báo. |
| BR-27 | Tiêu đề mục tối đa 191 ký tự và không được chỉ có khoảng trắng; nội dung tối đa 20.000 ký tự; tiến độ là số nguyên 0–100 hoặc null; hạn là ngày hợp lệ hoặc null. API cho các trường hạn/tiến độ ở cả ba loại, dù form chỉ hiện theo loại ở mục 5.3. |
| BR-28 | Danh sách chia sẻ nhận tối đa 50 phần tử đầu vào, loại trùng khi lưu; không chia sẻ cho chính tài khoản, chỉ nhận mã người dùng có nhân viên workflow đang hoạt động. API không bắt người nhận thuộc cùng công ty với ngữ cảnh hiện tại. |
| BR-29 | Người duyệt được cố định lúc gửi; thay cơ cấu sau đó không tự phân lại yêu cầu pending. Giữ bản sao không cấm chủ mục gửi chuyển lần nữa sau khi yêu cầu trước đã kết thúc. |

Nguồn: [workspace repository](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/PersonalWorkspace/PersonalWorkspaceRepository.php), [guard](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/Company/PersonalWorkspaceGuard.php), [lọc công ty trên web](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/workspace/utils/exclude-personal-workspace.ts), [nghiệp vụ Riêng tư](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/PersonalWorkspace/), [MoveApproverResolver](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/PersonalWorkspace/MoveApproverResolver.php), [OrganizationLookup](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/Hrm/OrganizationLookup.php), [thông báo](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/PersonalWorkspace/PersonalMoveNotifier.php), [MyTaskRepository](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/MyTask/MyTaskRepository.php), [validation tuỳ chỉnh](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/UserHomePrefs/SaveHomePrefsValidation.php), [validation web](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/utils/prefs-validation.ts).

## 10. Acceptance Criteria — Tiêu chí chấp nhận

| Mã  | Given — Điều kiện | When — Thao tác | Then — Kết quả mong đợi |
|-----|-------------------|-----------------|-------------------------|
| AC-01 | Tài khoản chưa có workspace Cá nhân. | Gọi lần đầu, gọi lại và mở bộ chuyển. | Chỉ có một workspace Cá nhân; loại/tên đúng, hiển thị riêng với công ty thường. |
| AC-02 | Hai tài khoản khác nhau và một mục đã chia sẻ. | Người nhận đọc danh sách chia sẻ rồi thử dùng id workspace của chủ. | Đọc được đúng mục chia sẻ; không sửa được và không vào được workspace Cá nhân của chủ. |
| AC-03 | Có dữ liệu riêng và tác vụ ở nhiều công ty, gồm hạn quanh biên cửa sổ. | Mở Trang chủ, đổi cửa sổ và đánh dấu xong. | Chỉ tác vụ workspace đang mở và việc riêng phù hợp được gộp; Cần làm sớm luôn hiện; việc xong rời nhóm cần làm. |
| AC-04 | Chủ mục có ba loại dữ liệu. | Tạo, sửa, chia sẻ, thu hồi, xoá và đổi workspace. | Dữ liệu/loại/quyền giữ đúng quy tắc; mục đã xoá không còn trong danh sách; người ngoài không thấy. |
| AC-05 | Người gửi có người duyệt và quyền tạo tác vụ. | Gửi, sửa mục nguồn, gửi lần hai, rồi duyệt. | Một yêu cầu pending; lần hai 409; tác vụ tạo từ bản chụp lúc gửi, có đúng người và mã tác vụ. |
| AC-06 | Có yêu cầu pending. | Người gửi rút hoặc người duyệt từ chối kèm lý do; thử sai vai trò. | Trạng thái và quyền đúng ma trận; mục vẫn ở Riêng tư; từ chối thiếu lý do bị 422. |
| AC-07 | Người gửi là trưởng phòng hoặc không có người duyệt phù hợp. | Xác định người duyệt, rồi chuyển với/không với confirm. | Trưởng phòng đi lên trưởng node gần nhất; không có người duyệt thì thiếu confirm trả 422, xác nhận hợp lệ tạo ngay. |
| AC-08 | Có hai việc riêng tương đương. | Chuyển với giữ bản sao bật và tắt. | Cả hai tạo tác vụ; chỉ mục bật giữ bản sao còn trong danh sách riêng và không đồng bộ sửa về sau. |
| AC-09 | Có tác vụ đã xếp và tác vụ mới chưa xếp. | Đổi vị trí, tải lại, chuyển người/công ty và xếp lại theo hạn. | Thứ tự bền vững đúng phạm vi; việc mới nối cuối; xếp lại xoá thứ tự; các chế độ cũ không đổi. |
| AC-10 | Có cấu hình mặc định và cấu hình đã lưu. | Lưu hợp lệ, đổi workspace, rồi gửi id khối sai hoặc hơn 10 ghim. | Cấu hình hợp lệ dùng chung theo tài khoản; dữ liệu sai 422 và bản cũ giữ nguyên; các lựa chọn chỉ lưu không tự chạy. |

## 11. Messages — Câu chữ hiển thị

Chuỗi dưới đây lấy nguyên văn từ `messages/vn`; các biến `{...}` được giữ để thay bằng dữ liệu thử. Khóa không ghi namespace khác thuộc `personalWorkspace`. Các thông điệp backend và dạng lỗi nằm ở mục 13.

| Khóa | Nguyên văn | Khi hiển thị |
|------|------------|--------------|
| `workspace.name` | Cá nhân    | Tên workspace. |
| `workspace.always` | Luôn có    | Nhãn trong bộ chuyển. |
| `home.quickAdd.label` | Ghi nhanh việc riêng | Ô thêm nhanh. |
| `home.quickAdd.submit` | Lưu vào Riêng tư | Nút thêm nhanh. |
| `home.quickAdd.saved` | Đã lưu vào Riêng tư. | Thêm nhanh thành công. |
| `home.soon.empty` | Không có việc nào cần làm sớm. | Nhóm cần làm rỗng. |
| `home.soon.emptyNoAccess` | Không có việc riêng nào cần làm sớm. Bạn chưa có quyền xem công việc trong workspace này. | Không có việc riêng đến hạn và không có quyền My Task. |
| `home.review.empty` | Không có việc nào chờ bạn xác nhận. | Nhóm xác nhận rỗng. |
| `home.review.approve` | Duyệt chuyển | Quyết định yêu cầu chuyển. |
| `home.review.rejectTitle` | Từ chối yêu cầu chuyển | Hộp lý do từ chối. |
| `home.review.rejectHint` | Người gửi sẽ thấy lý do. Việc "{title}" vẫn nằm trong Riêng tư của họ. | Hướng dẫn trong hộp từ chối. |
| `home.completeFailed` | Không đánh dấu xong được. Vui lòng thử lại. | Đánh dấu xong lỗi. |
| `private.fields.titleRequired` | Vui lòng nhập tiêu đề | Tiêu đề trống trên form. |
| `private.delete.title` | Xoá mục riêng tư? | Xác nhận xoá. |
| `private.delete.description` | "{title}" sẽ bị xoá khỏi Riêng tư. | Nội dung xác nhận xoá. |
| `private.share.none` | Chưa chia sẻ cho ai. Chỉ mình bạn thấy. | Mục chưa chia sẻ. |
| `private.share.hint` | Người được chia sẻ xem và bình luận được, không sửa được. Mục vẫn nằm trong Riêng tư của bạn. | Hộp chia sẻ; chữ "bình luận" lệch chức năng hiện tại, xem mục 15. |
| `private.sharedWithMe.title` | Được chia sẻ với bạn | Danh sách mục nhận chia sẻ. |
| `private.sharedWithMe.hint` | Chỉ đọc. Chủ mục vẫn giữ quyền sửa. | Chú thích danh sách chia sẻ. |
| `private.pending.note` | Mục vẫn nằm trong Riêng tư và bạn vẫn sửa được. Bản được duyệt là bản lúc bạn gửi. | Mục đang chờ duyệt. |
| `private.pending.withdraw` | Rút lại yêu cầu | Hành động của người gửi. |
| `private.rejected.stays` | Mục vẫn ở Riêng tư, bạn gửi lại được. | Mục có yêu cầu bị từ chối. |
| `private.move.keepCopy` | Giữ một bản sao trong Riêng tư | Lựa chọn khi chuyển. |
| `private.move.noApprover` | Chưa có quản lý | Resolver trả không có người duyệt. |
| `private.move.approverFailed` | Không xác định được người duyệt. | API tải người duyệt lỗi trên web. |
| `private.move.selfConfirm` | Tôi tự xác nhận thay cho bước duyệt: mục này sẽ thuộc về {company} và không quay về Riêng tư được. | Ô xác nhận bắt buộc khi không có người duyệt. |
| `private.move.confirmRequest` | Gửi quản lý duyệt | Nút gửi khi có người duyệt. |
| `private.move.confirmSelf` | Tự xác nhận và chuyển | Nút chuyển ngay khi không có người duyệt. |
| `private.move.sent` | Đã gửi yêu cầu chuyển "{title}" cho {name} duyệt. Mục vẫn ở Riêng tư tới khi được duyệt. | Gửi duyệt thành công. |
| `private.move.done` | Bạn đã tự xác nhận. "{title}" đã thành việc trong {company}. Mục này không còn trong Riêng tư. | Tự xác nhận, không giữ bản sao. |
| `private.move.doneKept` | Bạn đã tự xác nhận. "{title}" đã thành việc trong {company}. Bản riêng tư vẫn được giữ. | Tự xác nhận, giữ bản sao. |
| `private.move.alreadyPending` | Mục này đang có yêu cầu chờ duyệt. | Mục đã có yêu cầu chờ. |
| `customize.start.note` | Hiện mới lưu lựa chọn này, chưa tự mở đúng trang khi bạn vào Gopany. | Cấu hình trang mở đầu. |
| `customize.brief.note` | Hiện mới lưu lựa chọn này; chưa có bản tin sáng được gửi. | Cấu hình bản tin. |
| `customize.focus.note` | Hiện mới lưu lựa chọn này; chưa có thông báo nào bị giữ lại. | Cấu hình giờ tập trung. |
| `customize.error.briefDays` | Bản tin sáng đang bật nhưng chưa chọn ngày gửi nào. | Web chặn lưu thiếu ngày. |
| `customize.error.focusRange` | Giờ tập trung phải bắt đầu trước giờ kết thúc. | Web chặn khoảng giờ không hợp lệ. |
| `customize.error.tooManyPins` | Chỉ ghim được tối đa 10 mục. | Web chặn quá số ghim. |
| `customize.loadFailed` | Chưa lấy được tuỳ chỉnh đang lưu nên chưa cho sửa, tránh ghi đè bằng giá trị mặc định. | Tải tuỳ chỉnh thất bại. |
| `myTask.view.order` | Ưu tiên của tôi | Chế độ xem thứ tự. |
| `myTask.order.hint` | Thứ tự chỉ mình bạn thấy, không đổi thứ tự trên bảng của dự án. Việc mới giao cho bạn được nối vào cuối danh sách. | Hướng dẫn thứ tự. |
| `myTask.order.incomplete` | Chưa tải hết danh sách việc nên tạm khoá việc xếp lại, để không làm mất vị trí của phần chưa tải. | Khoá xếp khi chưa tải đủ. |
| `myTask.order.reset` | Xếp lại theo hạn | Xoá thứ tự thủ công. |
| `myTask.order.moveUp` | Đưa lên    | Đưa tác vụ lên một vị trí. |
| `myTask.order.moveDown` | Đưa xuống  | Đưa tác vụ xuống một vị trí. |

Nguồn: [personal-workspace.json](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/messages/vn/personal-workspace/personal-workspace.json), [my-task.json](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/messages/vn/workflow/my-task.json).

## 12. Permission Matrix — Ma trận quyền

Các vai trò xét đối với cùng một mục và một yêu cầu chuyển. Một người có nhiều vai trò được xét theo quan hệ cụ thể; mọi người đều có thể quản lý workspace và cấu hình của chính mình. "Theo quyền dự án" không có nghĩa mọi thành viên công ty đều đọc được tác vụ.

| Hành động | Chủ workspace Cá nhân | Người được chia sẻ | Người duyệt | Người gửi | Thành viên khác công ty đích | Người dùng khác bất kỳ |
|-----------|-----------------------|--------------------|-------------|-----------|------------------------------|------------------------|
| Vào workspace Cá nhân chứa mục | Được.                 | Không.             | Không.      | Được vì là chủ. | Không.                       | Không.                 |
| Đọc mục nguồn qua danh sách riêng | Được.                 | Không; dùng danh sách chia sẻ. | Không; chỉ thấy yêu cầu/bản chụp. | Được.     | Không.                       | Không.                 |
| Đọc mục qua danh sách chia sẻ | Không áp dụng cho mục của mình. | Được khi còn chia sẻ. | Chỉ khi cũng được chia sẻ. | Không áp dụng cho mục của mình. | Chỉ khi được chia sẻ.        | Chỉ khi được chia sẻ.  |
| Sửa/xoá/chia sẻ mục nguồn | Được.                 | Không.             | Không.      | Được.     | Không.                       | Không.                 |
| Gửi yêu cầu chuyển task | Được nếu đủ quyền đích. | Không.             | Không thay chủ. | Được nếu đủ quyền đích. | Không.                       | Không.                 |
| Xem yêu cầu chuyển | Được với yêu cầu của mình. | Không chỉ nhờ chia sẻ. | Được với yêu cầu phân cho mình. | Được.     | Không.                       | Không.                 |
| Rút yêu cầu pending | Được với yêu cầu của mình. | Không.             | Không thay người gửi. | Được.     | Không.                       | Không.                 |
| Duyệt/từ chối pending | Không chỉ nhờ là chủ. | Không.             | Được với yêu cầu phân cho mình. | Không tự duyệt yêu cầu đã gửi quản lý. | Không.                       | Không.                 |
| Tự xác nhận | Được khi resolver không có người duyệt và đủ quyền đích. | Không.             | Không thay người gửi. | Được với confirm hợp lệ. | Không.                       | Không.                 |
| Đọc/sửa tác vụ đã tạo | Theo quyền dự án/tác vụ. | Theo quyền dự án/tác vụ. | Theo quyền dự án/tác vụ. | Theo quyền dự án/tác vụ. | Theo quyền dự án/tác vụ.     | Không nếu không có quyền đích. |
| Đổi ưu tiên hoặc home-prefs của chủ | Chỉ dữ liệu của mình. | Không.             | Không.      | Chỉ dữ liệu của mình. | Không.                       | Không.                 |

Nguồn: [PersonalWorkspaceGuard](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/Company/PersonalWorkspaceGuard.php), [PersonalActor](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/PersonalWorkspace/PersonalActor.php), [các handler và guard chuyển](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/PersonalWorkspace/), [cập nhật thứ tự](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/MyTask/UpdateMyTaskOrder/), [home-prefs](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Core/Components/UserHomePrefs/).

## 13. API cho Tester

### 13.1. Ngữ cảnh và endpoint

Qua gateway, tiền tố **H** là `/hrm-api/api/v1`, tiền tố **W** là `/hrm-api-workflow/api/v1`. Trong ứng dụng backend, hai nhóm tương ứng là `/api/v1` và `/api/workflow/v1`. Route của tính năng được đăng ký bằng attribute trong controller và `config/route-attributes.php`, không có khai báo chuỗi endpoint tương ứng trong `source/routes/`.

Các request cần token đăng nhập hợp lệ. `GET /me/personal-workspace` và GET/PUT home-prefs không bắt buộc `x-company-id`; nếu truyền workspace Cá nhân của người khác thì guard HRM trả 403. Với workflow, header chọn dòng nhân viên hoạt động dùng xác thực, bắt buộc khi tài khoản có nhiều dòng nhân viên hoạt động; dữ liệu Riêng tư vẫn theo tài khoản. `companyId` trong yêu cầu chuyển là công ty đích, có thể khác workspace đang mở.

Không dùng lẫn `ownerUserId` của workspace (id tài khoản HRM), `sharedWith`/`approver.userId` (mã người dùng HRM) và id nhân viên workflow. Chỉ dùng id lấy từ dữ liệu thử đã xác nhận.

| Method và endpoint | Input chính | Thành công và dữ liệu cần kiểm |
|--------------------|-------------|--------------------------------|
| `GET H/me/personal-workspace` | Không có body. | 200; `data={id,name:"Cá nhân",type:"personal",ownerUserId}`. Gọi lại cùng id. |
| `GET H/me/home-prefs` | Không có body. | 200; cấu hình đã lưu hoặc mặc định. |
| `PUT H/me/home-prefs` | Toàn bộ cấu hình như ví dụ bên dưới. | 200; `data` là cấu hình được chuẩn hoá; message `Đã lưu tuỳ chỉnh trang chủ`. |
| `GET H/auth/companies` | Theo luồng xác thực hiện có. | 200; `activeCompanies`, `invitedCompanies` có thêm `type`. API có thể chứa personal; web phải lọc ở nơi chỉ nhận công ty thường. |
| `GET W/me/personal-items` | `kind=task`, `note` hoặc `goal`, có thể bỏ. | 200; `data` là mảng mục của mình, mới cập nhật trước; không phân trang. |
| `POST W/me/personal-items` | `kind,title`; tùy chọn `body,dueAt,progress,sharedWith`. | 201; `data` là mục mới, message `Đã tạo mục`. |
| `PATCH W/me/personal-items/{id}` | Chỉ trường cần sửa; không được đổi loại. | 200; mục sau sửa. `sharedWith:[]` gỡ toàn bộ người nhận. |
| `DELETE W/me/personal-items/{id}` | Không có body. | 200; `data=null`, message `Đã xoá mục`; pending của mục chuyển sang withdrawn. |
| `GET W/me/shared-personal-items` | Không có bộ lọc riêng. | 200; mảng mục được chia sẻ, `owner`, `readOnly:true`; không trả `sharedWith` hoặc `pendingMove`. |
| `GET W/me/move-approver` | `companyId` bắt buộc, số nguyên dương. | 200; `data={approver:{userId,name}}` hoặc `{approver:null}`. |
| `POST W/me/personal-items/{id}/moves` | `companyId,projectId`; `keepCopy,confirm` mặc định false. | Có người duyệt: 201, `data={move,task:null}`. Tự xác nhận: 200, `data={move,task:{id,code}}`. |
| `GET W/me/personal-moves` | `role=requester` mặc định hoặc `approver`; tùy chọn `status`, `companyId`. | 200; mảng yêu cầu mới nhất trước, tối đa 100; không phân trang. Trạng thái hợp lệ: pending, approved, rejected, withdrawn, self_confirmed. |
| `POST W/personal-moves/{id}/approve` | Không có body nghiệp vụ. | 200; `data={move,task:{id,code}}`, message `Đã duyệt yêu cầu chuyển việc`. |
| `POST W/personal-moves/{id}/reject` | `reason` bắt buộc, không trắng, tối đa 500 ký tự. | 200; `data={move}`, message `Đã từ chối yêu cầu chuyển việc`. |
| `POST W/personal-moves/{id}/withdraw` | Không có body nghiệp vụ. | 200; `data={move}`, message `Đã rút lại yêu cầu chuyển việc`. |
| `PUT W/my-task/order` | `taskIds` là mảng bắt buộc có mặt, tối đa 1.000 số nguyên dương không trùng; cho phép rỗng. | 200; `data.taskIds` là danh sách thực lưu sau khi bỏ id không thuộc phạm vi My Task. |
| `GET W/my-task?sortBy=manual` | Ngữ cảnh công ty và tham số My Task hiện có. | 200; nhóm có vị trí trước, nhóm chưa có vị trí sau. `state=done` vẫn sắp theo ngày hoàn thành. |

Nguồn: [controller HRM](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Presentation/API/Controllers/PersonalWorkspace/GetPersonalWorkspaceController.php), [controller home-prefs](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Presentation/API/Controllers/UserHomePrefs/), [ListUserCompanyHandler](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Core/Components/Account/ListUserCompany/ListUserCompanyHandler.php), [controller workflow](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Presentation/API/Controllers/PersonalWorkspace/), [controller thứ tự](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Presentation/API/Controllers/MyTask/UpdateMyTaskOrderController.php), [đăng ký route](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/config/route-attributes.php), [endpoint web](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/constants/api-endpoints/endpoints/personal-workspace.ts).

### 13.2. Request/response rút gọn

Ví dụ cấu hình hợp lệ; các mảng rỗng là giá trị hợp lệ, không phải trường được bỏ khỏi PUT:

```json
{
  "widgets": {
    "order": ["review", "upcoming", "own", "attendance", "week", "agenda", "pins", "docs", "feed"],
    "off": []
  },
  "start": "home",
  "dueWindowDays": 1,
  "brief": {"enabled": true, "time": "08:00", "days": ["T2", "T3", "T4", "T5", "T6"]},
  "focus": {"enabled": false, "from": "09:00", "to": "11:00"},
  "pins": []
}
```

Tạo việc riêng chỉ cần `{"kind":"task","title":"Việc kiểm thử"}`. Trường tùy chọn có thể dùng `{"body":"Nội dung kiểm thử","dueAt":null,"progress":0,"sharedWith":[]}`. Tiêu đề tối đa 191 ký tự, nội dung tối đa 20.000 ký tự, tiến độ 0–100 hoặc null; hạn phải là ngày hợp lệ. API hạn nhận cả thời gian nhưng lúc chuyển sang tác vụ chỉ giữ ngày.

Response thành công bọc `{status:"success",code,message,data}`. Mục riêng có `id,kind,title,body,dueAt,progress,createdAt,updatedAt,sharedWith,pendingMove`. `pendingMove` là null hoặc thông tin yêu cầu đang chờ, gồm công ty/dự án, người duyệt và lựa chọn giữ bản sao. Mục được chia sẻ thay phần riêng của chủ bằng `owner` và `readOnly:true`.

Gửi chuyển dùng `{"companyId":<id công ty thử>,"projectId":<id dự án thử>,"keepCopy":false,"confirm":true}`; thay các ký hiệu bằng số trước khi gửi. `confirm=true` không bỏ qua người duyệt nếu resolver vẫn tìm được người duyệt. Response move chứa `id,itemId,status,companyId,projectId,projectName,keepCopy,snapshot,requester,approver,reason,resultTaskId,resultTaskCode,createdAt,decidedAt`. Các trường người là `{userId,name}` hoặc null; không đưa tên thực vào bằng chứng công khai.

### 13.3. Lỗi và thông điệp backend

HTTP status và mã trong body phải được kiểm riêng. Lỗi nghiệp vụ personal của workflow thường chỉ có `status,code,message`, không có `errorCode` riêng. Lỗi validation workflow là HTTP 422, `errorCode=11000`, message **Lỗi dữ liệu**, với `errors.<field>` là mảng chuỗi. Validation phía HRM cũng có HTTP 422 và `errorCode=11000`, nhưng `errors.<field>` là mảng object `{rule,message,module,...}`.

| Tình huống | HTTP / mã | Thông điệp nguyên văn và trường cần kiểm |
|------------|-----------|------------------------------------------|
| Truy cập workspace Cá nhân của người khác qua guard HRM. | 403; `errorCode=21009`, `module=user`, `rule=forbidden`. | `Bạn không có quyền truy cập workspace Cá nhân này` |
| AuthJwtVerify không tìm được dòng thành viên của công ty header. | 403; `errorCode=21009`. | `Bạn không có quyền truy cập công ty này` — xảy ra trước guard Cá nhân ở nhánh này. |
| Workflow không có nhân viên cho công ty header. | 403; `code=staff_not_found`. | `Forbidden` — không dùng kỳ vọng lỗi 21009 cho middleware workflow. |
| Không sở hữu mục, mục không tồn tại, đã xoá hoặc đã chuyển không giữ bản sao. | 404.      | `Không tìm thấy mục`                     |
| Không thuộc công ty đích. | 403.      | `Bạn không phải thành viên của công ty này` |
| Thiếu quyền tạo tác vụ khi gửi. | 403.      | `Bạn không có quyền tạo tác vụ trong dự án này` |
| Gửi lần hai khi có pending. | 409.      | `Mục này đang có yêu cầu chuyển chờ duyệt` |
| Không liên quan hoặc không có yêu cầu. | 404.      | `Không tìm thấy yêu cầu chuyển việc`     |
| Đúng vai trò, payload hợp lệ nhưng xử lý lại yêu cầu đã kết thúc. | 409.      | `Yêu cầu chuyển việc đã được xử lý`      |
| Người gửi thử duyệt/từ chối. | 403.      | `Chỉ người duyệt được thực hiện thao tác này` |
| Người duyệt thử rút yêu cầu. | 403.      | `Chỉ người gửi được rút lại yêu cầu`     |
| Không có người duyệt, thiếu confirm=true. | 422; `errorCode=11000`, `errors.confirm`. | `Bạn chưa có quản lý trực tiếp. Vui lòng xác nhận để chuyển việc vào dự án` |
| Chuyển note/goal. | 422; `errors.kind`. | `Chỉ việc riêng mới chuyển được ra dự án` |
| Đổi loại mục sau tạo. | 422; `errors.kind`. | `Không đổi được loại mục`                |
| Tiêu đề rỗng / quá dài. | 422; `errors.title`. | `Vui lòng nhập tiêu đề` / `Tiêu đề tối đa 191 ký tự` |
| Tiến độ không nguyên / ngoài khoảng. | 422; `errors.progress`. | `Tiến độ phải là số nguyên` / `Tiến độ từ 0 đến 100` |
| Quá giới hạn người nhận / tự chia sẻ / UID đúng kiểu nhưng không có nhân viên workflow hoạt động tương ứng. | 422; `errors.sharedWith`. | `Chia sẻ tối đa 50 người` / `Không thể chia sẻ cho chính mình` / `Có người được chia sẻ không tồn tại` |
| Thiếu lý do từ chối / lý do quá dài. | 422; `errors.reason`. | `Vui lòng nhập lý do từ chối` / `Lý do tối đa 500 ký tự` |
| Người gửi không còn hoạt động tại lúc duyệt. | 422; `errors.requester`. | `Người gửi yêu cầu không còn hoạt động`  |
| Thứ tự gửi quá 1.000 id / id trùng. | 422; lỗi taskIds hoặc phần tử. | `Tối đa 1000 tác vụ` / `Mã tác vụ bị trùng` |
| Tuỳ chỉnh sai id khối, trùng id, cửa sổ hạn, giờ hoặc quá số ghim. | 422; `errorCode=11000`. | `Lỗi dữ liệu`; đọc object lỗi ở đúng trường, không dùng thông điệp web thay cho message backend. |

Nguồn: [guard HRM](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/Company/PersonalWorkspaceGuard.php), [AuthJwtVerifyMiddleware](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/User/AuthJwtVerifyMiddleware.php), [middleware workflow](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Support/Infrastructure/OAuth2/OAuth2AuthenticateMiddleware.php), [handler/input personal](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/PersonalWorkspace/), [validation thứ tự](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/MyTask/UpdateMyTaskOrder/UpdateMyTaskOrderCommand.php), [renderer workflow](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/Shared/WorkflowExceptionRenderer.php), [renderer HRM](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/bootstrap/app.php).

Validation home-prefs không khai báo câu riêng cho từng rule chuẩn. Mẫu tiếng Việt dưới đây được chép nguyên văn từ backend; `:attribute`, `:max` là chỗ framework thay giá trị. Ngôn ngữ response phụ thuộc locale backend, không tự suy ra từ locale `vn` trên web. Mặc định khai báo `APP_LOCALE` là `en`; chưa xác nhận locale đang chạy trên Test.

| Dữ liệu sai | Trường/rule cần kiểm | Mẫu thông điệp nguồn |
|-------------|----------------------|----------------------|
| Id khối lạ hoặc `soon`, start sai, dueWindowDays ngoài 1–3. | `widgets.order.N` / `widgets.off.N` / `start` / `dueWindowDays`; rule `in`. | `:attribute không hợp lệ` khi dùng bản dịch `vi`. |
| Quá 10 ghim. | `pins`; rule `max`, `value="10"`, `type=array`. | `:attribute không được có quá :max phần tử` khi dùng bản dịch `vi`. |
| Thiếu một trường bắt buộc. | Trường tương ứng; rule `required` hoặc `present`. | `:attribute không được để trống` / `:attribute phải được gửi lên` khi dùng bản dịch `vi`. |
| Id ghim là mảng hoặc chuỗi dài quá giới hạn. | `pins.N.id`; rule custom. | `The {$attribute} must be a non-empty string or integer of at most 100 characters.` là chuỗi gốc trong validator; `{$attribute}` được thay bằng tên trường. |
| Id khối trùng hoặc giờ sai định dạng. | Trường tương ứng; rule `distinct` hoặc `date_format`. | Không có câu riêng trong validator home-prefs; ghi lại nguyên response theo locale thực khi kiểm, không gán câu tự dịch. |

Nguồn: [SaveHomePrefsValidation](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Infrastructure/UserHomePrefs/SaveHomePrefsValidation.php), [validation tiếng Việt](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/lang/vi/validation.php), [locale mặc định](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/config/app.php), [HomePrefsTest](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/tests/Feature/HomePrefsTest.php).

Khi duyệt mà người gửi đã mất quyền tạo tác vụ, lỗi đi qua luồng tạo hiện có và có thể là 422 tại `errors.permission`, khác lỗi 403 lúc gửi. Hạn ngoài khoảng dự án được validation tác vụ báo tại `errors.startDate` dù nội dung lỗi nói ngày kết thúc; cần ghi đúng field thực tế khi báo lỗi. UID chia sẻ sai kiểu hoặc không dương bị 422 tại phần tử `sharedWith.N`, với message theo rule/locale thực tế. Thao tác từ chối kiểm reason trước quyền và trạng thái; gửi reason thiếu/sai có thể nhận 422 trước 403/404/409.

Thông báo chuyển dùng tiêu đề backend nguyên văn: **Yêu cầu chuyển việc riêng vào dự án**, **Yêu cầu chuyển việc được duyệt**, **Yêu cầu chuyển việc bị từ chối**, **Việc riêng được chuyển vào dự án không qua duyệt**. Hoạt động tự xác nhận có ghi chú **Tự xác nhận vì chưa có quản lý trực tiếp**. Không có thông báo riêng khi chia sẻ, rút yêu cầu hoặc xoá mục trong các handler tính năng này.

Nguồn thông báo: [PersonalMoveNotifier](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Infrastructure/PersonalWorkspace/PersonalMoveNotifier.php), [PersonalMoveCompleter](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Core/Components/PersonalWorkspace/Shared/PersonalMoveCompleter.php).

## 14. Test Cases — Ca kiểm thử

Các ca dưới đây chưa được ghi nhận chạy đạt trên Test. Dùng ngày kiểm làm mốc D và ghi múi giờ trình duyệt/backend; với việc riêng, kiểm riêng hạn chỉ có ngày và hạn có giờ. "Gọi API" dùng dữ liệu thử đã được cấp, không sửa DB thật để tạo tình huống.

| Mã  | Mục đích | Tiền điều kiện và dữ liệu | Các bước | Kết quả mong đợi | Ưu tiên |
|-----|----------|---------------------------|----------|------------------|---------|
| TC-01 | Tạo lần đầu và chống tạo bản thứ hai. | Tài khoản chưa có Cá nhân; phiên đăng nhập hợp lệ. | Gọi GET personal-workspace không header công ty; gọi lại, tải lại và mở bộ chuyển. | 200, name/type đúng, cùng id ở các lần sau, một Cá nhân trong bộ chuyển. Hai tài khoản khác nhau có id khác nhau. | Cao     |
| TC-02 | Chặn header Cá nhân của người khác. | Chủ đã có workspace; người ngoài có token riêng. | Người ngoài gọi H/me/personal-workspace và H/me/home-prefs với x-company-id của chủ; kiểm thêm route có Verify/Basic và W/me/personal-items. | Nhóm HRM bị 403, code/message theo mục 13; workflow không có membership bị 403 staff_not_found. Không trả nội dung của chủ. Nhánh membership bất thường cần kiểm riêng theo câu hỏi mở. | Cao     |
| TC-03 | Chuyển workspace và hồi quy công ty thường. | Cá nhân và hai công ty thường; có thư mời thử. | Mở trang chọn/bộ chuyển, chọn Cá nhân rồi công ty, thử phím số và luồng thư mời. | Cá nhân ở đầu, Luôn có; sidebar Cá nhân bốn mục; công ty vẫn Tổng quan/menu cũ; phím số không tính Cá nhân; luồng công ty/thư mời giữ hành vi. | Cao     |
| TC-04 | Lọc Cá nhân ở nơi chỉ nhận công ty. | Một tài khoản chỉ quản trị Cá nhân; biến thể quản trị công ty thật; response có/thiếu type. | Kiểm auth/companies, danh sách công ty thường, tự chọn workspace, tạo công ty, ô chọn công ty chia sẻ/chuyển. | API giữ type; web lọc theo type hoặc id fallback, không lẫn Cá nhân vào đích công ty; chỉ quản trị Cá nhân không chặn tạo công ty thật, luật cũ với công ty thật còn hiệu lực. | Cao     |
| TC-05 | Gộp đúng phạm vi và biên hạn. | Task ở hai công ty; việc riêng D−1, D, D+1, D+2, D+3, D+4, không hạn, progress=100; note/goal có hạn. | Mở Trang chủ Cá nhân, đối chiếu header My Task, đổi cửa sổ 1/2/3; kiểm quanh giờ hạn. | Không gom task công ty khác; chỉ task riêng có hạn chưa xong tham gia; đúng biên cửa sổ, không trùng Cần làm sớm/Sắp tới; Riêng tư đứng trước các dự án. | Cao     |
| TC-06 | Khối cố định, trạng thái rỗng và thiếu quyền. | Không có việc cần làm; biến thể không có WORKFLOW.GET_LIST hoặc quyền chấm công. | Mở Trang chủ, xem thông điệp và thử tắt Cần làm sớm trong tuỳ chỉnh. | Cần làm sớm luôn hiện, không tắt/di chuyển; message rỗng đúng trường hợp; không gọi/hiện nguồn cần quyền khi không đủ; own/docs chưa hiện. | Cao     |
| TC-07 | Các khối phụ và giới hạn hiển thị. | Có inbox, pending moves, agenda, hoạt động, summary và dữ liệu vượt trần. | Đối chiếu khối review, upcoming, week, agenda, feed với API; kiểm có/không quyền. | Review gồm move của tài khoản và tối đa 5 inbox; upcoming hiện tối đa 5; feed tối đa 6; week không cộng việc riêng; agenda không lấy lịch ngoài. Các trần tải ở mục 15 được ghi rõ khi nghiệm thu. | Trung bình |
| TC-08 | Thêm nhanh và đánh dấu xong. | Có việc riêng có hạn và task được phép đóng. | Ghi nhanh tiêu đề hợp lệ/rỗng/192 ký tự; đánh dấu xong hai nguồn, mô phỏng lỗi mạng ở phiên thử. | Lưu hợp lệ tạo task riêng không hạn, không parse ngày từ tên; trường sai bị chặn; hoàn thành cập nhật đúng nguồn, lỗi hoàn tác hiển thị tạm và báo lỗi. | Cao     |
| TC-09 | CRUD ba loại và dữ liệu theo tài khoản. | Chủ mục dùng được hai workspace. | Tạo từng loại, sửa tiêu đề/nội dung, lưu, tải lại và đổi workspace; thử PATCH đổi kind. | Ba loại được giữ đúng; sửa chỉ có hiệu lực sau lưu; cùng dữ liệu Riêng tư giữa workspace; đổi kind bị 422. | Cao     |
| TC-10 | Biên dữ liệu mục riêng. | Có mục thử của từng loại. | Kiểm UI rồi gửi API tiêu đề trắng/191/192 ký tự, body 20.000/20.001; progress null/0/100/−1/101/số lẻ; ngày hợp lệ/sai. | API chỉ lưu dữ liệu đúng BR-27, sai trả 422 đúng field/message và giữ dữ liệu cũ. UI có giới hạn nhập, làm tròn/chặn khoảng tiến độ hoặc khoá lưu trước khi gọi; không đòi UI luôn phát request 422. | Cao     |
| TC-11 | Xoá và trạng thái đang chờ. | Có mục thường và mục pending. | Huỷ rồi xác nhận xoá mục thường; quan sát nút xoá của pending; chủ gọi DELETE API cho pending. | Huỷ không xoá; xác nhận làm mục biến mất; web khoá xoá pending, API vẫn xoá mềm và rút pending; không tạo tác vụ. | Cao     |
| TC-12 | Chia sẻ chỉ đọc và thu hồi. | Chủ, người nhận và người không được chia sẻ. | Chọn người, Áp dụng, kiểm trước khi lưu; Lưu thay đổi; người nhận mở danh sách; thử sửa/xoá bằng API; thu hồi rồi tải lại. | Chưa lưu chưa chia sẻ; sau lưu chỉ người nhận đọc được; API sửa/xoá trả 404, không có bình luận; thu hồi làm mục mất khỏi danh sách. | Cao     |
| TC-13 | Biên chia sẻ và chọn người qua công ty. | Chủ tham gia hai công ty; các UID hợp lệ, chính chủ, UID không tồn tại. | Chọn người ở hai công ty; gửi API 50/51 phần tử, tự chia sẻ, UID sai và UID trùng. | 50 hợp lệ, 51 bị 422; tự chia sẻ/UID không tồn tại bị 422; UID trùng được chuẩn hoá, quyền đọc không mở cho người ngoài danh sách. | Cao     |
| TC-14 | Xác định trưởng phòng của nhân viên. | Cây khối > phòng > nhóm chức năng; trưởng hoạt động và đã đồng bộ workflow. | Người thuộc nhóm gọi move-approver cho công ty đích; thử công ty không tham gia. | Trả đúng trưởng phòng gần nhất; công ty không tham gia trả 403; không lấy trưởng từ workspace khác. | Cao     |
| TC-15 | Người gửi là trưởng phòng. | Trưởng phòng; có trưởng khối, biến thể khối thiếu trưởng nhưng ban phía trên có trưởng. | Tra người duyệt và gửi ở từng cây. | Lấy trưởng node trên gần nhất có trưởng khác người gửi; bỏ qua node thiếu trưởng; không bắt node trên phải là phòng. | Cao     |
| TC-16 | Không tìm được người duyệt và lỗi cơ cấu. | Không có phòng/trưởng; biến thể trưởng thiếu staff hoạt động hoặc lỗi đọc cơ cấu trong môi trường kiểm soát. | Tra resolver; kiểm lỗi HTTP lần đầu chưa cache và lỗi tải lại sau kết quả approver=null. | Backend trả null theo BR-09 và yêu cầu tự xác nhận; lỗi cơ cấu có log. Web lỗi lần đầu chưa kết quả thì khoá gửi; lỗi tải lại có thể giữ nhánh cũ và cho gửi, backend tra lại. Ghi điểm này để BA chốt. | Cao     |
| TC-17 | Gửi duyệt hợp lệ và thông báo. | Task riêng, dự án đủ quyền, người duyệt có dữ liệu tổ chức hợp lệ. | Chọn đích, gửi; người gửi xem pending, người duyệt mở Trang chủ và thông báo. | 201, pending, task=null; mục còn ở Riêng tư, đúng người duyệt và bản chụp; có thông báo requested trỏ dự án, chưa có tác vụ mới. | Cao     |
| TC-18 | Chặn gửi lần hai và tranh chấp. | Một task đang pending; hai phiên cùng chủ. | Gửi lại, đồng thời gửi hai request ở môi trường thử cho một task mới. | Lần gửi thêm 409 đúng message; tối đa một pending cho mỗi mục; không nhân đôi tác vụ. Kết quả đồng thời phải ghi riêng với loại DB. | Cao     |
| TC-19 | Rút và gửi lại. | Có pending, người gửi và người duyệt. | Người duyệt thử rút; người gửi rút; thử rút lần nữa rồi gửi lại. | Người duyệt 403; người gửi thành công withdrawn; rút lặp 409; mục còn, gửi mới được; không có thông báo rút riêng. | Cao     |
| TC-20 | Duyệt và dùng bản chụp. | Pending có title/body/hạn/progress; người gửi còn quyền. | Sửa mục sau gửi và lưu, rồi người duyệt duyệt; đọc tác vụ/hoạt động. | 200 approved, task có id/code; dữ liệu từ bản lúc gửi, hạn chỉ giữ ngày, người tạo/thực hiện/giao là người gửi; có TASK_MOVED_FROM_PERSONAL và báo người gửi. | Cao     |
| TC-21 | Từ chối có lý do và gửi lại. | Pending và người duyệt.   | Kiểm UI rồi gửi API lý do trắng/500/501 ký tự; từ chối hợp lệ, người gửi xem lý do rồi gửi lại. | UI khoá gửi khi trắng và giới hạn 500 ký tự; API trắng/quá 500 trả 422. 500 hợp lệ tạo rejected; mục vẫn ở Riêng tư, có thông báo và lý do, gửi lại được. | Cao     |
| TC-22 | Quyền xử lý và trạng thái đã kết thúc. | Người gửi, người duyệt, thành viên khác/admin không là duyệt; yêu cầu approved/rejected/withdrawn. | Thử duyệt/từ chối/rút bằng từng vai trò và lặp quyết định; luôn gửi reason hợp lệ khi từ chối để kiểm riêng quyền/trạng thái. | Người gửi duyệt/từ chối bị 403; người không liên quan 404; đúng vai trò nhưng yêu cầu hết pending bị 409; không tạo thêm tác vụ. | Cao     |
| TC-23 | Tự xác nhận và thiếu xác nhận. | Người gửi không có người duyệt, đủ quyền dự án. | Gửi thiếu confirm hoặc false; sau đó confirm=true; thử confirm=true ở trường hợp có người duyệt. | Thiếu/false nhận 422 errors.confirm nguyên văn; true tạo ngay self_confirmed, HTTP 200, có hoạt động và báo admin khác người gửi; có người duyệt vẫn pending. | Cao     |
| TC-24 | Giữ một bản sao bật. | Task có chia sẻ; người gửi chọn keepCopy=true. | Duyệt hoặc tự xác nhận; tải lại Riêng tư và danh sách chia sẻ, sửa riêng/tác vụ sau chuyển. | Tác vụ tạo, mục riêng và chia sẻ vẫn còn, pendingMove=null; hai bản sửa độc lập; gửi chuyển mới vẫn được nếu đủ điều kiện. | Cao     |
| TC-25 | Giữ một bản sao tắt. | Task đã chia sẻ, keepCopy=false. | Duyệt hoặc tự xác nhận; kiểm danh sách của chủ/người nhận và gọi PATCH mục cũ. | Tác vụ có mã; mục nguồn bị ẩn ở cả hai danh sách, PATCH cũ 404; không có chuyển ngược từ tác vụ về Riêng tư. | Cao     |
| TC-26 | Quyền đích, loại mục và hạn dự án. | Note/goal với đích đủ quyền; task với dự án sai công ty/không tồn tại, thiếu quyền hoặc hạn ngoài khoảng dự án. | Gửi từng biến thể, rồi sửa dữ liệu cho hợp lệ. | Note/goal 422; thiếu membership/quyền hoặc không tìm được vai trò ở dự án sai/không tồn tại bị 403 trước validation tác vụ. Qua bước quyền mới kiểm dữ liệu dự án/hạn và có thể trả 422; không tạo yêu cầu/tác vụ, ghi đúng field ngày. | Cao     |
| TC-27 | Thay dữ liệu sau khi đã gửi. | Pending; biến thể người gửi mất quyền/không hoạt động, thay trưởng phòng hoặc sửa ngày dự án. | Thử duyệt bằng người cũ/người mới, kiểm lỗi và dữ liệu sau đó. | Người duyệt vẫn là người lưu lúc gửi; người mới không tự có quyền. Mất quyền hoặc dữ liệu tạo task không còn hợp lệ thì không hoàn tất chuyển; ghi 422 thực tế và không coi pending là đã duyệt. | Cao     |
| TC-28 | Người nhận và lỗi thông báo. | Các trạng thái chuyển; nhiều admin, người gửi cũng admin; môi trường thử có thể kiểm lỗi notifier. | Gửi/duyệt/từ chối/tự xác nhận, bấm thông báo; kiểm lỗi giao thông báo. | Đúng nhóm nhận, tiêu đề, dự án; tự xác nhận không báo lại chính người gửi; lỗi notifier không huỷ kết quả. Không mặc định đã kiểm realtime chỉ vì API thành công. | Cao     |
| TC-29 | Thứ tự sau tải lại và cách ly người/công ty. | Nhiều task thấy được; hai người và hai công ty. | Ở Ưu tiên của tôi dùng lên/xuống, tải lại, đổi người và công ty, xem bảng dự án. | Vị trí đã lưu giữ nguyên đúng người/công ty; không đổi bảng dự án, không có kéo thả hiện tại; không trộn việc riêng vào danh sách. | Cao     |
| TC-30 | Việc mới nối cuối và xếp lại theo hạn. | Đã lưu thứ tự; có task mới giao sau đó, gồm task không hạn. | Làm mới, quan sát nhóm cuối, bấm Xếp lại theo hạn và tải lại. | Task chưa có vị trí nối sau, theo hạn rồi ưu tiên/id; task không hạn cuối nhóm chưa xếp. Reset gửi taskIds=\[\] và trở về mặc định. | Cao     |
| TC-31 | Tải chưa đủ và validation thứ tự. | Danh sách nhiều trang; lỗi trang sau hoặc hơn 1.000 task; id ngoài phạm vi. | Quan sát khoá nút, gọi API id trùng/không dương/1.001 id; gửi id không được thấy. | Web khoá reorder/reset khi chưa đủ; dữ liệu sai bị 422; id ngoài phạm vi bị bỏ khỏi danh sách thực lưu, không cấp quyền mới. | Cao     |
| TC-32 | Hồi quy My Task cũ. | Task mở/đã xong, NTH/NGV/NLQ, inbox và lịch; có thứ tự thủ công đã lưu. | Mở Danh sách, Kanban, Lịch, Agenda, Cần xem xét; đổi quan hệ/bộ lọc; gọi state=done&sortBy=manual. | Các màn/bộ lọc cũ giữ hành vi; không gửi manual thì sort cũ không đổi; done vẫn theo thời điểm hoàn thành; không lỗi do bảng thứ tự. | Cao     |
| TC-33 | Mặc định, lưu và khôi phục tuỳ chỉnh. | Tài khoản chưa lưu, sau đó có cấu hình khác mặc định. | GET, sửa thứ tự/bật tắt, lưu, tải lại; Khôi phục mặc định trước/sau bấm lưu. | Giá trị đúng mục 5.6; lưu giữ được; khôi phục chỉ draft cho tới khi lưu; soon cố định, own/docs chưa hiện nhưng ID được giữ. | Cao     |
| TC-34 | Id khối sai, trùng và thiếu khối. | Một cấu hình hợp lệ đã lưu. | PUT order/off có id lạ, soon, trùng; thử order ngắn hoặc rỗng. | Id sai/trùng 422 đúng field, cấu hình cũ giữ nguyên; order ngắn/rỗng hợp lệ, web bổ sung khối thiếu theo mặc định; không tắt soon. | Cao     |
| TC-35 | Biên ghim. | Cấu hình có 0/10 ghim hợp lệ và biến thể 11 ghim/id sai/type/title quá dài. | PUT từng trường hợp, mở Home/Tuỳ chỉnh, bỏ ghim rồi lưu. | Tối đa 10 được lưu, 11 và trường sai 422; project có link, loại khác chỉ tên; bỏ ghim có hiệu lực sau lưu; chưa có nút thêm ghim. | Cao     |
| TC-36 | Tuỳ chỉnh dùng ở workspace khác. | Một tài khoản ở Cá nhân và công ty thường; tài khoản thứ hai. | Lưu ở Cá nhân, GET theo header công ty khác, mở lại Tuỳ chỉnh/Home; đọc bằng tài khoản thứ hai. | Tài khoản đầu nhận cùng cấu hình; người thứ hai độc lập. Tổng quan công ty không bị thay thành Trang chủ Cá nhân. | Cao     |
| TC-37 | Trang mở đầu, bản tin và giờ tập trung chỉ lưu. | Cấu hình start/tasks/last, brief/focus bật hoặc tắt. | Lưu, tải lại, mở app; quan sát chú thích. Thử bật brief không ngày hoặc focus from≥to trên web và API. | Cấu hình giữ được nhưng chưa tự điều hướng/gửi tin/giữ thông báo; web chặn hai điều kiện liên trường, API hiện có thể nhận, ghi khác biệt để BA chốt. | Cao     |
| TC-38 | Validation tuỳ chỉnh còn lại và lỗi tải. | Có cấu hình đã lưu.       | PUT start sai, dueWindowDays 0/4, giờ 8:00/24:00, ngày T9/trùng; làm lỗi GET trước khi sửa. | 422 đúng field và rule, dữ liệu cũ giữ nguyên; GET lỗi chặn editor và có Thử lại; không lưu đè mặc định. | Cao     |
| TC-39 | Nhiều tài khoản và trình bày. | Các vai trò thật trong môi trường thử; màn rộng/hẹp, light/dark, vn/en. | Đi toàn luồng, kiểm trạng thái rỗng/lỗi, dấu tiếng Việt, bàn phím, thứ tự hai nhóm khối; thử đổi mục khi chưa lưu. | Không lộ dữ liệu qua cache/đổi phiên, thao tác và chữ đọc được; ghi rõ thiếu cảnh báo mất draft, giới hạn bố cục và phần chưa đi màn; không ghi đạt khi chưa thực thi. | Cao     |
| TC-40 | Cửa kiểm MySQL và đầu cuối có người duyệt. | Dev/Test được phép nghiệm thu, tổ chức và nhân sự thật của bộ dữ liệu thử; DevOps xác nhận schema. | Đối chiếu migration, thực hiện gửi→duyệt→tác vụ→thông báo bằng nhiều vai trò; chạy hồi quy MyTask cũ trên MySQL trong quy trình kiểm được duyệt. | Có bằng chứng độc lập cho migration dev ngoài Test, MyTask MySQL và E2E có duyệt; nếu thiếu giữ trạng thái chưa kiểm. Không dùng test SQLite hoặc merge commit làm kết quả thay thế. | Cao     |

Nguồn thiết kế ca kiểm: [PersonalWorkspaceTest](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/tests/Feature/PersonalWorkspaceTest.php), [HomePrefsTest](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/tests/Feature/HomePrefsTest.php), [PersonalItemsTest](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/tests/Workflow/Feature/PersonalItemsTest.php), [PersonalMovesTest](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/tests/Workflow/Feature/PersonalMovesTest.php), [MyTaskManualOrderTest](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/tests/Workflow/Feature/MyTaskManualOrderTest.php), [test logic web](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/utils/__tests__/), [test lọc công ty](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/workspace/utils/__tests__/exclude-personal-workspace.test.ts). Các ca biên hoặc tích hợp bổ sung trong bảng không đồng nghĩa đã có test tự động tương ứng.

## 15. Giới hạn đã biết và Câu hỏi mở

### 15.1. Giới hạn và bằng chứng hiện có

* Chưa có bằng chứng chạy thử đầu cuối có người duyệt thật trên dev hoặc Test. Báo cáo phase 2 của plan gộp có test dùng dữ liệu tổ chức trên SQLite; cụm "người duyệt thật" trong báo cáo này không chứng minh đã đi toàn luồng trên môi trường triển khai.
* Migration workspace Cá nhân đã chạy trên Test ngày 31/10/2026. Riêng migration trên MySQL dev ngoài Test và bộ test MyTask cũ trên MySQL vẫn chưa có bằng chứng đã hoàn tất sau báo cáo phase 2. Không ghi rằng migration chưa từng chạy trên Test.
* Báo cáo phase 3 xác nhận tsc, lint phần sửa và bộ test liên quan đã qua ở thời điểm báo cáo; bộ test toàn web còn lỗi baseline. Báo cáo không có kiểm trình duyệt, nên chưa có bằng chứng đi giao diện bằng nhiều tài khoản, dark mode hoặc locale en. Kết quả lịch sử không xác nhận bản chạy hiện tại.
* Chưa có kiểm đồng thời trên MySQL cho tạo workspace hoặc gửi/duyệt chuyển. Ràng buộc unique và transaction trong code là cơ chế bảo vệ, không thay kết quả thực nghiệm.
* Các mục "Không làm trong bước 1" ở mục 2 vẫn ngoài phạm vi: tổng hợp xuyên workspace, lịch ngoài, gói/giá/thanh toán/lượt Goni, Goni đọc Riêng tư/gửi bản tin, chuyển note/goal ra công ty và mobile.
* `start`, `brief`, `focus` chỉ lưu. `own`, `docs` chưa dựng. Ghim chỉ có thao tác bỏ trên web; chỉ ghim project có liên kết. Ưu tiên và khối tuỳ chỉnh dùng nút lên/xuống, chưa kéo thả.
* Home chỉ tải trang đầu tối đa 100 tác vụ dự án cho Cần làm sớm; Sắp tới tải tối đa 30 tác vụ dự án rồi trộn việc riêng và hiện 5 mục; review hiện tối đa 5 inbox nhưng số đếm có thể lấy tổng; feed hiện tối đa 6 hoạt động. Danh sách move bị giới hạn 100 và không phân trang. Manual order tải tối đa 10 trang × 100; nếu còn dữ liệu thì khoá xếp. Không coi các số hiển thị này là toàn bộ công việc.
* Yêu cầu chuyển của tài khoản trong **Chờ bạn xác nhận** không gửi bộ lọc companyId; vì vậy có thể gồm yêu cầu ở các công ty mà tài khoản là người duyệt. Đây khác phạm vi tác vụ My Task chỉ theo workspace đang mở.
* Web chia sẻ chỉ đọc dù gợi ý có chữ bình luận; **Áp dụng** còn cần **Lưu thay đổi**. Web khoá xoá pending trong khi API cho xoá và rút yêu cầu. Editor chưa có tự lưu/cảnh báo mất sửa; hộp duyệt ở Home chỉ trình bày tiêu đề bản chụp, không có màn đọc toàn bộ body/hạn/tiến độ của yêu cầu.
* Cấu hình thứ tự khối chỉ có hiệu lực trong từng nhóm cột; màn hẹp cũng đặt toàn bộ nhóm công việc trước nhóm tham khảo. Lời mô tả "theo đúng thứ tự" trong phần xem trước chưa diễn đạt giới hạn này.
* Người duyệt chốt lúc gửi; lỗi đọc tổ chức hoặc thiếu dữ liệu đồng bộ có thể dẫn tới tự xác nhận. Hạn có giờ khi chuyển mất phần giờ. Giữ bản sao cho phép tiếp tục gửi chuyển sau khi yêu cầu trước kết thúc; chưa có chặn chuyển lặp cùng nội dung.
* Plan nói chặn mọi API với header workspace Cá nhân của người khác. Code HRM có guard chủ sở hữu; middleware workflow hiện chọn nhân viên theo tài khoản/công ty/active và không kiểm riêng `companies.type/owner_user_id`. Khi không có membership thì workflow trả 403; chưa có bảo đảm tương đương guard HRM nếu dữ liệu bất thường tạo thêm membership trong Cá nhân. Quyền sở hữu mục Riêng tư vẫn kiểm theo tài khoản.

Nguồn giới hạn: các plan/báo cáo ở đầu tài liệu; [hook Home](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/hooks/use-home-work.ts), [review](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/hooks/use-review-items.ts), [bố cục khối](https://gitlab.gopany.tech/web/gopany-operation-fe-v2/-/blob/dev/source/src/features/personal-workspace/utils/widget-order.ts), [middleware workflow](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/src/Workflow/Support/Infrastructure/OAuth2/OAuth2AuthenticateMiddleware.php), [bootstrap middleware](https://gitlab.gopany.tech/web/hrm-api/-/blob/dev/source/bootstrap/app.php).

### 15.2. Câu hỏi mở cần chốt


 1. **Bằng chứng môi trường:** ai thực hiện và cung cấp kết quả migration MySQL dev ngoài Test, test MyTask cũ trên MySQL và E2E có người duyệt thật trên dev/Test? Cần bổ sung kiểm nhiều tài khoản, dark mode và en ở mức nào trước nghiệm thu? — Người chốt: BA và Tester, phối hợp backend/frontend/DevOps — Hạn chốt: \[TBD\].
 2. **Nhánh tự xác nhận:** có chấp nhận cùng một nhánh cho "không có trưởng", "trưởng chưa đồng bộ" và "lỗi đọc cơ cấu", với cùng câu chữ "chưa có quản lý", hay cần phân biệt và chặn lỗi hạ tầng? Phòng không có trưởng hiện không tự tìm trưởng cấp trên. — Người chốt: BA và backend — Hạn chốt: \[TBD\].
 3. **Người duyệt và phạm vi yêu cầu:** có giữ người duyệt đã chốt khi cơ cấu thay đổi, và có cần cách xử lý yêu cầu treo khi người duyệt không còn hoạt động? Home hiện gom yêu cầu duyệt của tài khoản qua các công ty nhưng chỉ gom tác vụ trong workspace đang mở; có giữ cách phân biệt này không? — Người chốt: BA, phối hợp backend/frontend — Hạn chốt: \[TBD\].
 4. **Chia sẻ và màn duyệt:** sửa câu "xem và bình luận" thành chỉ đọc, hay bổ sung bình luận ở phạm vi sau? Người duyệt chỉ thấy tiêu đề trên Home đã đủ để quyết định, hay cần đọc bản chụp nội dung/hạn/tiến độ? Có cần làm rõ Áp dụng còn phải Lưu thay đổi? — Người chốt: BA và frontend — Hạn chốt: \[TBD\].
 5. **Dữ liệu chuyển:** có chấp nhận bỏ giờ của hạn, giữ tiến độ nhưng tạo tác vụ theo trạng thái mở mặc định, và cho chuyển lại mục đã giữ bản sao không? Lỗi hạn cuối đang gắn vào field startDate có cần thống nhất để Tester/người dùng hiểu đúng không? — Người chốt: BA và backend — Hạn chốt: \[TBD\].
 6. **Khác biệt UI/API:** có giữ web khoá xoá pending còn API cho xoá kèm rút, và web chặn bản tin không ngày/giờ tập trung đảo chiều còn API nhận không? Có cần cảnh báo mất bản sửa trước đổi mục/gửi chuyển và khoá gửi khi tải lại người duyệt lỗi nhưng còn kết quả lưu tạm? — Người chốt: BA, frontend và backend — Hạn chốt: \[TBD\].
 7. **Tuỳ chỉnh và thao tác sắp xếp:** yêu cầu "kéo lên xuống" có chấp nhận nút lên/xuống hiện tại hay bắt buộc kéo thả? Chấp nhận thứ tự trong từng nhóm cột, cấu hình trang mở đầu chỉ lưu, thiếu nút thêm ghim và hai khối chưa dựng tới đâu trong nghiệm thu bước 1? — Người chốt: BA và frontend — Hạn chốt: \[TBD\].
 8. **Giới hạn dữ liệu và vận hành:** có chấp nhận các trần tải Home/move/manual order, và cần ngưỡng hiệu năng nào? Cần bằng chứng nào cho thông báo đến đúng người, mở đúng dự án và xử lý lỗi giao thông báo? — Người chốt: BA và Tester, phối hợp backend/DevOps — Hạn chốt: \[TBD\].
 9. **Ranh giới workspace Cá nhân:** yêu cầu "mọi API" có cần guard chủ sở hữu tương đương ở workflow kể cả khi xuất hiện membership của người khác? Cần chốt kiểm quyền My Task, đồng bộ nhân viên của workspace mới và mã người nhận từ `users/all-active` trên môi trường thật trước khi kết luận phân quyền đầu cuối đạt. — Người chốt: BA và backend, phối hợp frontend/Tester — Hạn chốt: \[TBD\].
10. **Lệch các mô tả cũ:** dùng code hiện tại thay các ý cũ "tạo khi đăng ký", dữ liệu riêng theo company_id, đọc tổ chức qua kết nối riêng, chỉ lấy trưởng phòng cấp trên và trạng thái "chưa gộp dev". Các điểm này đã có nguồn hiện tại ở trên; BA cần xác nhận các tài liệu nghiệp vụ liên quan cùng áp dụng ranh giới tài khoản, tạo lần gọi đầu và tuyến trưởng mọi loại node cấp trên. — Người chốt: BA, phối hợp backend — Hạn chốt: \[TBD\].

## 16. Change Log — Lịch sử thay đổi

| Phiên bản | Ngày | Người cập nhật | Nội dung |
|-----------|------|----------------|----------|
| 1.0       | 20/11/2026, Asia/Saigon. | Codex.         | Đặc tả NR-WORKSPACE-PERSONAL theo code hiện tại, gồm 21 FR, 29 BR, 10 AC và 40 TC; nêu trạng thái Test, giới hạn và các câu hỏi cần chốt. |