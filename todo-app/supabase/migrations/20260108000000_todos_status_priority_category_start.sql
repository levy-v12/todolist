-- Phiên bản 1 (SRS-TASKV1): thêm trạng thái, mức ưu tiên, danh mục và ngày bắt
-- đầu cho public.todos. Chạy SAU 20260107000000. Chạy lại an toàn.
--
-- status:    'todo' | 'in_progress' | 'completed', not null, mặc định 'todo'.
-- priority:  'low' | 'medium' | 'high', cho phép null, KHÔNG có mặc định (D1).
-- category:  'work' | 'personal' | 'study', cho phép null, KHÔNG có mặc định (D1).
-- start_at:  timestamptz, cho phép null; nếu có cả due_at thì start_at <= due_at.
--
-- Dữ liệu cũ (BR-06 + D1): is_done = true -> status 'completed'; is_done = false
-- -> status 'todo'; priority, category, start_at = null.
-- Cột is_done được giữ song song với status (ứng dụng ghi cả hai, BR-07).
--
-- Không đổi RLS và không đổi policy nào. Chỉ mở thêm grant update theo cột
-- (BR-11); insert/select/delete đã được cấp cấp-bảng ở 20260103000000.

alter table public.todos
  add column if not exists status text not null default 'todo',
  add column if not exists priority text,
  add column if not exists category text,
  add column if not exists start_at timestamptz;

alter table public.todos drop constraint if exists todos_status_check;
alter table public.todos
  add constraint todos_status_check
  check (status in ('todo', 'in_progress', 'completed'));

alter table public.todos drop constraint if exists todos_priority_check;
alter table public.todos
  add constraint todos_priority_check
  check (priority is null or priority in ('low', 'medium', 'high'));

alter table public.todos drop constraint if exists todos_category_check;
alter table public.todos
  add constraint todos_category_check
  check (category is null or category in ('work', 'personal', 'study'));

-- BR-05: ngày bắt đầu không được sau hạn (null ở một trong hai thì bỏ qua).
alter table public.todos drop constraint if exists todos_start_before_due_check;
alter table public.todos
  add constraint todos_start_before_due_check
  check (start_at is null or due_at is null or start_at <= due_at);

-- Chuyển dữ liệu cũ. Cột mới mặc định 'todo' nên chỉ cần nâng dòng đã xong.
update public.todos
set status = 'completed'
where is_done = true
  and status <> 'completed';

-- BR-11: mở update theo cột cho bốn cột mới (nối tiếp 20260103000000).
grant update (status, priority, category, start_at)
  on public.todos to authenticated;
