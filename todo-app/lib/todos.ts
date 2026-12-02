export const TITLE_MAX_LENGTH = 200;

export type TitleValidation =
  | { ok: true; title: string }
  | { ok: false; error: string };

// Bỏ khoảng trắng hai đầu, chỉ nhận tiêu đề dài 1-200 ký tự.
export function validateTitle(input: unknown): TitleValidation {
  if (typeof input !== "string") {
    return { ok: false, error: "Vui lòng nhập tiêu đề công việc." };
  }
  const title = input.trim();
  if (title.length === 0) {
    return { ok: false, error: "Vui lòng nhập tiêu đề công việc." };
  }
  if (title.length > TITLE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Tiêu đề không được dài quá ${TITLE_MAX_LENGTH} ký tự.`,
    };
  }
  return { ok: true, title };
}

export type DueAtValidation =
  | { ok: true; dueAt: string | null }
  | { ok: false; error: string };

// Ngày giờ hẹn là tuỳ chọn: rỗng thì trả về null, có giá trị thì chuẩn hoá ISO.
export function validateDueAt(input: unknown): DueAtValidation {
  if (input === null || input === undefined) {
    return { ok: true, dueAt: null };
  }
  if (typeof input !== "string") {
    return { ok: false, error: "Ngày giờ hẹn không hợp lệ." };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: true, dueAt: null };
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, error: "Ngày giờ hẹn không hợp lệ." };
  }
  return { ok: true, dueAt: parsed.toISOString() };
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// id lấy từ form không đáng tin: chỉ nhận chuỗi đúng dạng UUID.
export function isUuid(input: unknown): input is string {
  return typeof input === "string" && UUID_PATTERN.test(input);
}

// --- Phiên bản 1: trạng thái, ưu tiên, danh mục, ngày bắt đầu (SRS-TASKV1) ---

export const TODO_STATUSES = ["todo", "in_progress", "completed"] as const;
export const TODO_PRIORITIES = ["low", "medium", "high"] as const;
export const TODO_CATEGORIES = ["work", "personal", "study"] as const;

export type TodoStatus = (typeof TODO_STATUSES)[number];
export type TodoPriority = (typeof TODO_PRIORITIES)[number];
export type TodoCategory = (typeof TODO_CATEGORIES)[number];

export const STATUS_LABELS: Record<TodoStatus, string> = {
  todo: "Cần làm",
  in_progress: "Đang làm",
  completed: "Hoàn thành",
};
export const PRIORITY_LABELS: Record<TodoPriority, string> = {
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
};
export const CATEGORY_LABELS: Record<TodoCategory, string> = {
  work: "Công việc",
  personal: "Cá nhân",
  study: "Học tập",
};

// Chuỗi rỗng / null / undefined = "không chọn". Giá trị khác phải khớp chính xác
// (phân biệt hoa thường), không tự sửa.
function parseEnum<T extends string>(
  input: unknown,
  allowed: readonly T[],
): { ok: true; value: T | null } | { ok: false } {
  if (input === null || input === undefined) return { ok: true, value: null };
  if (typeof input !== "string") return { ok: false };
  if (input.length === 0) return { ok: true, value: null };
  return (allowed as readonly string[]).includes(input)
    ? { ok: true, value: input as T }
    : { ok: false };
}

export type StatusValidation =
  | { ok: true; status: TodoStatus | null }
  | { ok: false; error: string };

// status không bao giờ null trong DB: null ở đây nghĩa là "không gửi", nơi gọi
// quyết định (thêm mới -> mặc định todo, cập nhật -> giữ nguyên).
export function validateStatus(input: unknown): StatusValidation {
  const parsed = parseEnum(input, TODO_STATUSES);
  if (!parsed.ok) return { ok: false, error: "Trạng thái không hợp lệ." };
  return { ok: true, status: parsed.value };
}

export type PriorityValidation =
  | { ok: true; priority: TodoPriority | null }
  | { ok: false; error: string };

// D1: ưu tiên để trống được (null), không có mặc định.
export function validatePriority(input: unknown): PriorityValidation {
  const parsed = parseEnum(input, TODO_PRIORITIES);
  if (!parsed.ok) return { ok: false, error: "Mức ưu tiên không hợp lệ." };
  return { ok: true, priority: parsed.value };
}

export type CategoryValidation =
  | { ok: true; category: TodoCategory | null }
  | { ok: false; error: string };

// D1: danh mục để trống được (null), không có mặc định.
export function validateCategory(input: unknown): CategoryValidation {
  const parsed = parseEnum(input, TODO_CATEGORIES);
  if (!parsed.ok) return { ok: false, error: "Danh mục không hợp lệ." };
  return { ok: true, category: parsed.value };
}

export type StartAtValidation =
  | { ok: true; startAt: string | null }
  | { ok: false; error: string };

// Cùng quy tắc với due_at: rỗng = null, sai định dạng bị từ chối, lưu ISO UTC.
export function validateStartAt(input: unknown): StartAtValidation {
  const result = validateDueAt(input);
  if (!result.ok) return { ok: false, error: "Ngày bắt đầu không hợp lệ." };
  return { ok: true, startAt: result.dueAt };
}

// BR-05: có cả hai thì bắt đầu <= hạn (bằng nhau được nhận). Nhận ISO đã chuẩn hoá.
export function validateDateRange(
  startAt: string | null,
  dueAt: string | null,
): { ok: true } | { ok: false; error: string } {
  if (startAt && dueAt && new Date(startAt).getTime() > new Date(dueAt).getTime()) {
    return { ok: false, error: "Ngày bắt đầu phải trước hoặc bằng hạn." };
  }
  return { ok: true };
}
