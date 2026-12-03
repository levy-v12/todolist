# Changelog

## MVP — 2026-12-02

### Tính năng

- Tài khoản: đăng ký, đăng nhập, quên và đặt lại mật khẩu, đăng xuất.
- Note: thêm, sửa, xoá, xem, tìm kiếm.
- Công việc (theo `docs/srs/06-cong-viec-v1.md`):
  - Trạng thái: Cần làm, Đang thực hiện, Hoàn thành.
  - Ưu tiên, danh mục, ngày bắt đầu và hạn.
  - Lọc, sắp xếp.
  - Dashboard có thẻ Quá hạn.
- Mở rộng (theo `docs/srs/02-todo.md` và `docs/srs/03-google-calendar.md`):
  - Liên kết Google Calendar.
  - Nhắc nhở, lặp lại.
  - Ghi chú rich text.
  - Tệp đính kèm.

### Thay đổi gần nhất

- Menu đăng xuất ở khối tài khoản trong sidebar. Header bỏ email, Cài đặt, Đăng xuất.
- Sửa cảnh báo hydrate bằng `suppressHydrationWarning`.
- Chỉ báo Next.js dev chuyển sang góc trên phải.

### Migration

Chạy 8 file trong `supabase/migrations/` theo thứ tự:

1. `20260101000000_create_todos.sql`
2. `20260102000000_todos_update_delete.sql`
3. `20260103000000_todos_tighten_grants.sql`
4. `20260104000000_todos_schedule_and_google_calendar.sql`
5. `20260105000000_todos_content_and_attachments.sql`
6. `20260106000000_todos_repeat_and_media_attachments.sql`
7. `20260107000000_todos_reminder_and_google_cleanup.sql`
8. `20260108000000_todos_status_priority_category_start.sql`
