import {
  extractPlainTextFromHtml,
  type NoteAttachment,
} from "@/lib/note-content";
import { doesRepeatOccurOnDate, type RepeatRule } from "@/lib/repeat";
import type { TodoCategory, TodoPriority, TodoStatus } from "@/lib/todos";

export type TodoRecord = {
  id: string;
  title: string;
  is_done: boolean;
  created_at: string;
  due_at?: string | null;
  google_event_id?: string | null;
  google_event_link?: string | null;
  content?: string | null;
  attachments?: NoteAttachment[] | null;
  repeat_rule?: RepeatRule | null;
  reminder_minutes?: number | null;
  // Cột phiên bản 1. Thiếu cột (database cũ / truy vấn thử lại) thì coi như
  // status suy ra từ is_done, priority/category/start_at là null.
  status?: TodoStatus | null;
  priority?: TodoPriority | null;
  category?: TodoCategory | null;
  start_at?: string | null;
};

// Chỉ gồm thông tin không nhạy cảm; token không bao giờ ra khỏi server.
export type GoogleCalendarConnectionInfo = {
  enabled: boolean;
  googleEmail: string | null;
  hasOAuthConfig: boolean;
  // true khi Google đã thu hồi quyền / refresh token hết hạn: cần liên kết lại.
  needsReauth: boolean;
};

export type SidebarFilter = "all" | "today" | "active" | "done";
export type ViewMode = "calendar" | "grid" | "list" | "tab";
export type NoteTabKey = "all" | TodoStatus | "today";
export type StatusFilter = "all" | TodoStatus;
export type PriorityFilter = "all" | TodoPriority;
export type SortKey =
  | "newest"
  | "oldest"
  | "due"
  | "start"
  | "priority";

export type CalendarDay = {
  dateKey: string;
  dayNumber: number;
  isCurrentMonth: boolean;
};

const pad2 = (value: number): string => String(value).padStart(2, "0");

// Chuyển Date hoặc chuỗi ISO thành khoá YYYY-MM-DD theo giờ địa phương.
export function toLocalDateKey(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayKey(now: Date = new Date()): string {
  return toLocalDateKey(now);
}

// Ưu tiên ngày giờ hẹn (due_at) để hiển thị trên lịch, nếu chưa đặt thì dùng created_at.
export function getTodoDisplayDate(todo: TodoRecord): string {
  return todo.due_at || todo.created_at;
}

// Tạo lưới lịch 7 cột bắt đầu từ Thứ 2 (T2 -> CN) cho tháng (monthIndex: 0-11).
export function getCalendarDays(year: number, monthIndex: number): CalendarDay[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // getDay(): CN = 0, T2 = 1 ... T7 = 6 -> đổi sang T2 = 0 ... CN = 6.
  const leadingDays = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

  const cells: CalendarDay[] = [];
  for (let index = 0; index < totalCells; index += 1) {
    const cellDate = new Date(year, monthIndex, 1 - leadingDays + index);
    cells.push({
      dateKey: toLocalDateKey(cellDate),
      dayNumber: cellDate.getDate(),
      isCurrentMonth:
        cellDate.getFullYear() === year && cellDate.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number,
): { year: number; monthIndex: number } {
  const next = new Date(year, monthIndex + delta, 1);
  return { year: next.getFullYear(), monthIndex: next.getMonth() };
}

// Trạng thái hiệu lực: dòng chưa có cột status thì suy ra từ is_done (BR-06).
export function getTodoStatus(todo: TodoRecord): TodoStatus {
  if (todo.status) return todo.status;
  return todo.is_done ? "completed" : "todo";
}

// BR-10: quá hạn khi due_at đã qua và chưa hoàn thành. Không có hạn thì không bao giờ quá hạn.
export function isOverdue(todo: TodoRecord, now: Date = new Date()): boolean {
  if (!todo.due_at) return false;
  if (getTodoStatus(todo) === "completed") return false;
  const due = new Date(todo.due_at).getTime();
  return !Number.isNaN(due) && due < now.getTime();
}

export function filterTodos(
  todos: TodoRecord[],
  filter: SidebarFilter,
  searchQuery: string,
  todayKey: string = getTodayKey(),
): TodoRecord[] {
  const query = searchQuery.trim().toLowerCase();
  return todos.filter((todo) => {
    const isDone = getTodoStatus(todo) === "completed";
    if (filter === "active" && isDone) return false;
    if (filter === "done" && !isDone) return false;
    if (
      filter === "today" &&
      toLocalDateKey(getTodoDisplayDate(todo)) !== todayKey
    ) {
      return false;
    }
    if (query.length > 0) {
      const inTitle = todo.title.toLowerCase().includes(query);
      const inContent = extractPlainTextFromHtml(todo.content)
        .toLowerCase()
        .includes(query);
      if (!inTitle && !inContent) {
        return false;
      }
    }
    return true;
  });
}

export function getTodoCounts(
  todos: TodoRecord[],
  todayKey: string = getTodayKey(),
): Record<SidebarFilter, number> {
  let today = 0;
  let active = 0;
  let done = 0;

  for (const todo of todos) {
    if (getTodoStatus(todo) === "completed") done += 1;
    else active += 1;
    if (toLocalDateKey(getTodoDisplayDate(todo)) === todayKey) today += 1;
  }

  return {
    all: todos.length,
    today,
    active,
    done,
  };
}

// FR-07, FR-08: giữ việc có status / priority bằng giá trị chọn; "all" không lọc.
// Lọc một mức ưu tiên cụ thể thì loại việc không có ưu tiên (D1).
export function filterByStatusAndPriority(
  todos: TodoRecord[],
  status: StatusFilter,
  priority: PriorityFilter,
): TodoRecord[] {
  return todos.filter((todo) => {
    if (status !== "all" && getTodoStatus(todo) !== status) return false;
    if (priority !== "all" && todo.priority !== priority) return false;
    return true;
  });
}

// BR-09 + D1: Cao 3, Trung bình 2, Thấp 1, không có ưu tiên 0 (xếp sau Thấp).
const PRIORITY_RANK: Record<TodoPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};
const priorityRank = (todo: TodoRecord): number =>
  todo.priority ? (PRIORITY_RANK[todo.priority] ?? 0) : 0;

// Thời điểm dạng số; thiếu hoặc không parse được thì null (xếp cuối).
function toTime(iso?: string | null): number | null {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? null : time;
}

// Tăng dần, giá trị rỗng xếp cuối.
function compareAscNullLast(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

// created_at giảm dần (mới nhất trước); dùng làm khoá phụ.
function compareCreatedDesc(a: TodoRecord, b: TodoRecord): number {
  return -compareAscNullLast(toTime(a.created_at), toTime(b.created_at)) || 0;
}

// FR-12, FR-13: trả về bản sao đã sắp, không đổi mảng gốc.
export function sortTodos(todos: TodoRecord[], sort: SortKey): TodoRecord[] {
  const copy = [...todos];
  const compare = (a: TodoRecord, b: TodoRecord): number => {
    switch (sort) {
      case "oldest":
        return compareAscNullLast(toTime(a.created_at), toTime(b.created_at));
      case "due":
        return (
          compareAscNullLast(toTime(a.due_at), toTime(b.due_at)) ||
          compareCreatedDesc(a, b)
        );
      case "start":
        return (
          compareAscNullLast(toTime(a.start_at), toTime(b.start_at)) ||
          compareCreatedDesc(a, b)
        );
      case "priority":
        return (
          priorityRank(b) - priorityRank(a) ||
          compareAscNullLast(toTime(a.due_at), toTime(b.due_at)) ||
          compareCreatedDesc(a, b)
        );
      case "newest":
      default:
        return compareCreatedDesc(a, b);
    }
  };
  return copy.sort(compare);
}

export type TodoViewOptions = {
  sidebar: SidebarFilter;
  search: string;
  status: StatusFilter;
  priority: PriorityFilter;
  sort: SortKey;
};

// FR-09: sidebar -> tìm kiếm -> trạng thái -> ưu tiên -> sắp xếp (kết hợp bằng VÀ).
export function applyTodoView(
  todos: TodoRecord[],
  options: TodoViewOptions,
  todayKey: string = getTodayKey(),
): TodoRecord[] {
  const matched = filterTodos(
    todos,
    options.sidebar,
    options.search,
    todayKey,
  );
  const narrowed = filterByStatusAndPriority(
    matched,
    options.status,
    options.priority,
  );
  return sortTodos(narrowed, options.sort);
}

// FR-10: lọc thêm theo tab đang chọn (tab "today" theo ngày hiển thị).
export function filterByTab(
  todos: TodoRecord[],
  tab: NoteTabKey,
  todayKey: string = getTodayKey(),
): TodoRecord[] {
  return todos.filter((todo) => {
    if (tab === "all") return true;
    if (tab === "today") {
      return toLocalDateKey(getTodoDisplayDate(todo)) === todayKey;
    }
    return getTodoStatus(todo) === tab;
  });
}

export function getTabCounts(
  todos: TodoRecord[],
  todayKey: string = getTodayKey(),
): Record<NoteTabKey, number> {
  const counts: Record<NoteTabKey, number> = {
    all: todos.length,
    todo: 0,
    in_progress: 0,
    completed: 0,
    today: 0,
  };
  for (const todo of todos) {
    counts[getTodoStatus(todo)] += 1;
    if (toLocalDateKey(getTodoDisplayDate(todo)) === todayKey) {
      counts.today += 1;
    }
  }
  return counts;
}

export type DashboardStats = {
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
  overdue: number;
  // Hoàn thành / Tổng số x 100, làm tròn xuống; Tổng số = 0 thì 0.
  percent: number;
};

// FR-16, FR-17, D2: đếm trên toàn bộ công việc, không phụ thuộc bộ lọc.
export function getDashboardStats(
  todos: TodoRecord[],
  now: Date = new Date(),
): DashboardStats {
  let completed = 0;
  let inProgress = 0;
  let todo = 0;
  let overdue = 0;
  for (const item of todos) {
    const status = getTodoStatus(item);
    if (status === "completed") completed += 1;
    else if (status === "in_progress") inProgress += 1;
    else todo += 1;
    if (isOverdue(item, now)) overdue += 1;
  }
  const total = completed + inProgress + todo;
  return {
    total,
    completed,
    inProgress,
    todo,
    overdue,
    percent: total > 0 ? Math.floor((completed * 100) / total) : 0,
  };
}

export function groupTodosByDate(
  todos: TodoRecord[],
): Record<string, TodoRecord[]> {
  const grouped: Record<string, TodoRecord[]> = {};
  for (const todo of todos) {
    const key = toLocalDateKey(getTodoDisplayDate(todo));
    if (!key) continue;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(todo);
  }
  return grouped;
}

export function groupTodosForCalendarDays(
  todos: TodoRecord[],
  days: CalendarDay[],
): Record<string, TodoRecord[]> {
  const grouped: Record<string, TodoRecord[]> = {};
  for (const day of days) {
    grouped[day.dateKey] = [];
  }
  for (const todo of todos) {
    const baseKey = toLocalDateKey(getTodoDisplayDate(todo));
    if (!baseKey) continue;
    if (!todo.repeat_rule?.enabled) {
      if (grouped[baseKey]) grouped[baseKey].push(todo);
      continue;
    }
    for (const day of days) {
      if (doesRepeatOccurOnDate(baseKey, day.dateKey, todo.repeat_rule)) {
        grouped[day.dateKey].push(todo);
      }
    }
  }
  return grouped;
}

export function formatTodoDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatTodoTimeOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function toLocalDateTimeInputValue(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDateKeyVi(dateKey: string): string {
  const parts = dateKey.split("-");
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatMonthYearVi(year: number, monthIndex: number): string {
  return `Tháng ${monthIndex + 1}, ${year}`;
}
