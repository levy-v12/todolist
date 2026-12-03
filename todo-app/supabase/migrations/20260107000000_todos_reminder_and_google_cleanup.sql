-- Thêm cài đặt nhắc nhở theo từng todo (reminder_minutes) và cờ needs_reauth cho
-- kết nối Google Calendar. Gỡ các dòng kết nối "demo" cũ. Chạy lại an toàn.
--
-- reminder_minutes: null = tắt nhắc nhở (mặc định); 0 = đúng giờ; n > 0 = nhắc
-- trước n phút. Ứng dụng chỉ ghi các giá trị 0, 5, 10, 30, 60, 1440. Khi đồng
-- bộ, giá trị ngoài 0..40320 hoặc không phải số nguyên bị bỏ qua (gửi sự kiện
-- không nhắc nhở), không sửa giá trị trong todo.
--
-- needs_reauth: true khi Google báo refresh token hết hạn hoặc bị thu hồi. Lúc đó
-- kết nối được chuyển về chưa liên kết và giao diện nhắc người dùng liên kết lại.

alter table public.todos
  add column if not exists reminder_minutes integer;

-- Insert đã được cấp cấp-bảng ở 20260103000000; chỉ cần cấp update theo cột.
grant update (reminder_minutes)
  on public.todos to authenticated;

alter table public.google_calendar_connections
  add column if not exists needs_reauth boolean not null default false;

-- Chế độ demo đã bị gỡ: dòng demo cũ được coi là chưa liên kết.
update public.google_calendar_connections
set enabled = false,
    mode = 'oauth',
    google_email = null,
    access_token = null,
    refresh_token = null,
    expires_at = null,
    updated_at = now()
where mode = 'demo';

-- Id dạng "demo-<uuid>" chỉ do chế độ demo cũ tạo ra, không tồn tại trên Google
-- Calendar. Xoá liên kết giả này để lần đồng bộ thật tạo sự kiện mới.
update public.todos
set google_event_id = null,
    google_event_link = null
where google_event_id like 'demo-%';
