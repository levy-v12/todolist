"use server";

import { revalidatePath } from "next/cache";
import {
  disconnectGoogleCalendarForUser,
  removeTodoFromGoogleCalendarIfLinked,
  syncTodosWithGoogleCalendar,
} from "@/lib/google-calendar";
import {
  sanitizeNoteHtml,
  validateAttachmentsPayload,
  type NoteAttachment,
} from "@/lib/note-content";
import { validateReminderMinutes } from "@/lib/reminders";
import { validateRepeatRule, type RepeatRule } from "@/lib/repeat";
import { createClient } from "@/lib/supabase/server";
import {
  isUuid,
  validateCategory,
  validateDateRange,
  validateDueAt,
  validatePriority,
  validateStartAt,
  validateStatus,
  validateTitle,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/todos";

export type AddTodoState = {
  error?: string;
  // Tăng sau mỗi lần thêm thành công để form xoá ô nhập.
  successCount: number;
  // Giữ lại nội dung đã nhập khi có lỗi để người dùng không phải gõ lại.
  title?: string;
};

const INVALID_REQUEST = "Yêu cầu không hợp lệ.";

// Server Action là endpoint công khai: tham số có thể không phải FormData.
const isFormData = (input: unknown): input is FormData =>
  input instanceof FormData;

// user_id không lấy từ form: cột có mặc định auth.uid() và RLS kiểm tra lại.
export async function addTodo(
  prevState: AddTodoState,
  formData: FormData,
): Promise<AddTodoState> {
  if (!isFormData(formData)) {
    return { error: INVALID_REQUEST, successCount: prevState.successCount };
  }
  const rawTitle = formData.get("title");
  const rawDueAt = formData.get("due_at");
  const rawContent = formData.get("content");
  const rawAttachments = formData.get("attachments");
  const rawRepeatRule = formData.get("repeat_rule");
  const rawReminder = formData.get("reminder_minutes");
  const rawStartAt = formData.get("start_at");
  const rawStatus = formData.get("status");
  const rawPriority = formData.get("priority");
  const rawCategory = formData.get("category");
  const typed = typeof rawTitle === "string" ? rawTitle : "";
  const fail = (error: string): AddTodoState => ({
    error,
    title: typed,
    successCount: prevState.successCount,
  });

  const validation = validateTitle(rawTitle);
  if (!validation.ok) return fail(validation.error);

  const startValidation = validateStartAt(rawStartAt);
  if (!startValidation.ok) return fail(startValidation.error);

  const dueValidation = validateDueAt(rawDueAt);
  if (!dueValidation.ok) return fail(dueValidation.error);

  const rangeValidation = validateDateRange(
    startValidation.startAt,
    dueValidation.dueAt,
  );
  if (!rangeValidation.ok) return fail(rangeValidation.error);

  const statusValidation = validateStatus(rawStatus);
  if (!statusValidation.ok) return fail(statusValidation.error);

  const priorityValidation = validatePriority(rawPriority);
  if (!priorityValidation.ok) return fail(priorityValidation.error);

  const categoryValidation = validateCategory(rawCategory);
  if (!categoryValidation.ok) return fail(categoryValidation.error);

  const safeContent = sanitizeNoteHtml(rawContent);
  const attachValidation = validateAttachmentsPayload(rawAttachments);
  if (!attachValidation.ok) return fail(attachValidation.error);

  const repeatValidation = validateRepeatRule(rawRepeatRule);
  if (!repeatValidation.ok) return fail(repeatValidation.error);

  const reminderValidation = validateReminderMinutes(rawReminder);
  if (!reminderValidation.ok) return fail(reminderValidation.error);

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return fail("Bạn cần đăng nhập để thêm công việc.");
    }

    // Không chọn thì không gửi cột: DB dùng mặc định (status = todo) hoặc null (D1).
    const hasOptionalFields =
      Boolean(startValidation.startAt) ||
      statusValidation.status !== null ||
      priorityValidation.priority !== null ||
      categoryValidation.category !== null ||
      Boolean(dueValidation.dueAt) ||
      safeContent.length > 0 ||
      attachValidation.attachments.length > 0 ||
      Boolean(repeatValidation.repeatRule) ||
      reminderValidation.minutes !== null;

    if (hasOptionalFields) {
      const insertPayload: {
        title: string;
        due_at?: string;
        content?: string;
        attachments?: NoteAttachment[];
        repeat_rule?: RepeatRule;
        reminder_minutes?: number;
        start_at?: string;
        status?: TodoStatus;
        is_done?: boolean;
        priority?: TodoPriority;
        category?: TodoCategory;
      } = { title: validation.title };

      if (startValidation.startAt) {
        insertPayload.start_at = startValidation.startAt;
      }
      if (statusValidation.status !== null) {
        insertPayload.status = statusValidation.status;
        // FR-05: is_done luôn bằng (status = completed).
        insertPayload.is_done = statusValidation.status === "completed";
      }
      if (priorityValidation.priority !== null) {
        insertPayload.priority = priorityValidation.priority;
      }
      if (categoryValidation.category !== null) {
        insertPayload.category = categoryValidation.category;
      }
      if (dueValidation.dueAt) insertPayload.due_at = dueValidation.dueAt;
      if (safeContent.length > 0) insertPayload.content = safeContent;
      if (attachValidation.attachments.length > 0) {
        insertPayload.attachments = attachValidation.attachments;
      }
      if (repeatValidation.repeatRule) {
        insertPayload.repeat_rule = repeatValidation.repeatRule;
      }
      if (reminderValidation.minutes !== null) {
        insertPayload.reminder_minutes = reminderValidation.minutes;
      }

      const { data, error } = await supabase
        .from("todos")
        .insert(insertPayload)
        .select("id");
      if (error) {
        return fail("Không thể thêm công việc. Vui lòng thử lại.");
      }
      const insertedId = data?.[0]?.id;
      if (insertedId && dueValidation.dueAt) {
        await syncAfterSave(supabase, user.id, insertedId);
      }
    } else {
      const { error } = await supabase
        .from("todos")
        .insert({ title: validation.title });
      if (error) {
        return fail("Không thể thêm công việc. Vui lòng thử lại.");
      }
    }
  } catch {
    return fail("Không thể thêm công việc. Vui lòng thử lại.");
  }

  revalidatePath("/");
  return { successCount: prevState.successCount + 1 };
}

// warning: Todo đã lưu thành công nhưng việc đồng bộ Google Calendar gặp lỗi.
export type TodoActionResult =
  | { ok: true; warning?: string }
  | { ok: false; error: string };
export type GoogleCalendarSyncResult =
  | { ok: true; syncedCount: number; mode?: "oauth" }
  | { ok: false; error: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;
type MutationResult = {
  data: { id: string; google_event_id?: string | null }[] | null;
  error: unknown;
};

// Đồng bộ lịch sau khi Todo đã lưu. Lỗi đồng bộ không bao giờ làm hỏng thao tác
// lưu Todo: trả về thông báo để nơi gọi hiển thị nếu cần.
async function syncAfterSave(
  supabase: Supabase,
  userId: string,
  todoId: string,
): Promise<string | undefined> {
  try {
    const result = await syncTodosWithGoogleCalendar(supabase, userId, todoId);
    return result.ok ? undefined : result.error;
  } catch {
    return "Không thể đồng bộ lên Google Calendar. Vui lòng thử lại.";
  }
}

const failure = (error: string): TodoActionResult => ({ ok: false, error });

// Phần chung của sửa/xoá: kiểm tra id, lấy người dùng, chạy truy vấn, phát hiện
// 0 dòng bị tác động (RLS lặng lẽ trả 0 dòng chứ không báo lỗi).
async function mutateTodo(
  rawId: FormDataEntryValue | null,
  messages: { login: string; failed: string },
  run: (
    supabase: Supabase,
    userId: string,
    id: string,
  ) => PromiseLike<MutationResult>,
): Promise<TodoActionResult> {
  if (!isUuid(rawId)) return failure("Công việc không hợp lệ.");

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return failure(messages.login);

    const { data, error } = await run(supabase, user.id, rawId);
    if (error) return failure(messages.failed);
    if (!data || data.length === 0) {
      // Làm mới để dòng đã bị xoá ở nơi khác biến khỏi danh sách.
      revalidatePath("/");
      return failure(
        "Không thể hoàn tất thao tác. Công việc có thể đã bị xoá hoặc bạn chưa có quyền thực hiện.",
      );
    }
  } catch {
    return failure(messages.failed);
  }

  revalidatePath("/");
  return { ok: true };
}

// user_id không lấy từ form. Lọc thêm theo user_id là lớp chặn thứ hai, lớp
// chính là RLS.
export async function setTodoDone(
  formData: FormData,
): Promise<TodoActionResult> {
  if (!isFormData(formData)) return failure(INVALID_REQUEST);
  const done = formData.get("is_done");
  if (done !== "true" && done !== "false") {
    return failure("Trạng thái công việc không hợp lệ.");
  }
  return mutateTodo(
    formData.get("id"),
    {
      login: "Bạn cần đăng nhập để cập nhật công việc.",
      failed: "Không thể cập nhật công việc. Vui lòng thử lại.",
    },
    (supabase, userId, id) =>
      supabase
        .from("todos")
        // BR-07: ghi cả status để không lệch với is_done.
        .update({
          is_done: done === "true",
          status: done === "true" ? "completed" : "todo",
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select("id"),
  );
}

// FR-04, FR-05: đổi trạng thái tự do giữa ba giá trị, ghi cả is_done.
export async function setTodoStatus(
  formData: FormData,
): Promise<TodoActionResult> {
  if (!isFormData(formData)) return failure(INVALID_REQUEST);
  const validation = validateStatus(formData.get("status"));
  if (!validation.ok) return failure(validation.error);
  const status = validation.status;
  // Rỗng không phải trạng thái hợp lệ ở action này.
  if (status === null) return failure("Trạng thái không hợp lệ.");
  return mutateTodo(
    formData.get("id"),
    {
      login: "Bạn cần đăng nhập để cập nhật công việc.",
      failed: "Không thể cập nhật công việc. Vui lòng thử lại.",
    },
    (supabase, userId, id) =>
      supabase
        .from("todos")
        .update({ status, is_done: status === "completed" })
        .eq("id", id)
        .eq("user_id", userId)
        .select("id"),
  );
}

export async function updateTodoTitle(
  formData: FormData,
): Promise<TodoActionResult> {
  if (!isFormData(formData)) return failure(INVALID_REQUEST);
  const validation = validateTitle(formData.get("title"));
  if (!validation.ok) return failure(validation.error);
  return mutateTodo(
    formData.get("id"),
    {
      login: "Bạn cần đăng nhập để sửa công việc.",
      failed: "Không thể sửa công việc. Vui lòng thử lại.",
    },
    async (supabase, userId, id) => {
      const result = await supabase
        .from("todos")
        .update({ title: validation.title })
        .eq("id", id)
        .eq("user_id", userId)
        .select("id");
      // Đổi tiêu đề thì cập nhật sự kiện tương ứng (nếu đã liên kết).
      if (!result.error && result.data && result.data.length > 0) {
        await syncAfterSave(supabase, userId, id);
      }
      return result;
    },
  );
}

export async function deleteTodo(formData: FormData): Promise<TodoActionResult> {
  if (!isFormData(formData)) return failure(INVALID_REQUEST);
  return mutateTodo(
    formData.get("id"),
    {
      login: "Bạn cần đăng nhập để xoá công việc.",
      failed: "Không thể xoá công việc. Vui lòng thử lại.",
    },
    async (supabase, userId, id) => {
      const result = await supabase
        .from("todos")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .select("id, google_event_id");
      // Xoá Todo thì xoá luôn sự kiện đã đồng bộ (không bao giờ ném lỗi).
      const eventId = result.data?.[0]?.google_event_id;
      if (!result.error && eventId) {
        await removeTodoFromGoogleCalendarIfLinked(supabase, userId, eventId);
      }
      return result;
    },
  );
}

export async function updateTodoDetails(
  formData: FormData,
): Promise<TodoActionResult> {
  if (!isFormData(formData)) return failure(INVALID_REQUEST);
  const rawId = formData.get("id");
  if (!isUuid(rawId)) return failure("Công việc không hợp lệ.");

  const titleValidation = validateTitle(formData.get("title"));
  if (!titleValidation.ok) return failure(titleValidation.error);

  const hasStartField = formData.has("start_at");
  const startValidation = hasStartField
    ? validateStartAt(formData.get("start_at"))
    : null;
  if (startValidation && !startValidation.ok) {
    return failure(startValidation.error);
  }

  const dueValidation = validateDueAt(formData.get("due_at"));
  if (!dueValidation.ok) return failure(dueValidation.error);

  if (startValidation && startValidation.ok) {
    const range = validateDateRange(startValidation.startAt, dueValidation.dueAt);
    if (!range.ok) return failure(range.error);
  }

  // Không gửi trường thì giữ nguyên cột (FR-03). status rỗng cũng giữ nguyên vì
  // cột không nhận null; priority/category rỗng thì đặt về null (D1).
  const statusValidation = formData.has("status")
    ? validateStatus(formData.get("status"))
    : null;
  if (statusValidation && !statusValidation.ok) {
    return failure(statusValidation.error);
  }
  const priorityValidation = formData.has("priority")
    ? validatePriority(formData.get("priority"))
    : null;
  if (priorityValidation && !priorityValidation.ok) {
    return failure(priorityValidation.error);
  }
  const categoryValidation = formData.has("category")
    ? validateCategory(formData.get("category"))
    : null;
  if (categoryValidation && !categoryValidation.ok) {
    return failure(categoryValidation.error);
  }

  const hasContentField = formData.has("content");
  const hasAttachmentsField = formData.has("attachments");
  const hasRepeatField = formData.has("repeat_rule");
  const hasReminderField = formData.has("reminder_minutes");
  const safeContent = hasContentField
    ? sanitizeNoteHtml(formData.get("content"))
    : undefined;
  const attachValidation = hasAttachmentsField
    ? validateAttachmentsPayload(formData.get("attachments"))
    : null;
  if (attachValidation && !attachValidation.ok) {
    return failure(attachValidation.error);
  }
  const repeatValidation = hasRepeatField
    ? validateRepeatRule(formData.get("repeat_rule"))
    : null;
  if (repeatValidation && !repeatValidation.ok) {
    return failure(repeatValidation.error);
  }
  // Không gửi trường nhắc nhở thì giữ nguyên giá trị đang lưu.
  const reminderValidation = hasReminderField
    ? validateReminderMinutes(formData.get("reminder_minutes"))
    : null;
  if (reminderValidation && !reminderValidation.ok) {
    return failure(reminderValidation.error);
  }

  let warning: string | undefined;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return failure("Bạn cần đăng nhập để cập nhật công việc.");

    const { data: existing } = await supabase
      .from("todos")
      .select("google_event_id, start_at")
      .eq("id", rawId)
      .eq("user_id", user.id)
      .maybeSingle<{ google_event_id: string | null; start_at: string | null }>();

    // Không gửi start_at thì so hạn mới với start_at đang lưu (BR-05).
    if (!hasStartField && existing) {
      const range = validateDateRange(existing.start_at, dueValidation.dueAt);
      if (!range.ok) return failure(range.error);
    }

    const updateFields: {
      title: string;
      due_at: string | null;
      content?: string;
      attachments?: NoteAttachment[];
      repeat_rule?: RepeatRule | null;
      reminder_minutes?: number | null;
      start_at?: string | null;
      status?: TodoStatus;
      is_done?: boolean;
      priority?: TodoPriority | null;
      category?: TodoCategory | null;
      google_event_id?: null;
      google_event_link?: null;
    } = {
      title: titleValidation.title,
      due_at: dueValidation.dueAt,
    };

    if (safeContent !== undefined) {
      updateFields.content = safeContent;
    }
    if (attachValidation && attachValidation.ok) {
      updateFields.attachments = attachValidation.attachments;
    }
    if (repeatValidation && repeatValidation.ok) {
      updateFields.repeat_rule = repeatValidation.repeatRule;
    }
    if (reminderValidation && reminderValidation.ok) {
      updateFields.reminder_minutes = reminderValidation.minutes;
    }

    if (startValidation && startValidation.ok) {
      updateFields.start_at = startValidation.startAt;
    }
    if (statusValidation && statusValidation.ok && statusValidation.status) {
      updateFields.status = statusValidation.status;
      updateFields.is_done = statusValidation.status === "completed";
    }
    if (priorityValidation && priorityValidation.ok) {
      updateFields.priority = priorityValidation.priority;
    }
    if (categoryValidation && categoryValidation.ok) {
      updateFields.category = categoryValidation.category;
    }

    if (!dueValidation.dueAt) {
      updateFields.google_event_id = null;
      updateFields.google_event_link = null;
    }

    const { data, error } = await supabase
      .from("todos")
      .update(updateFields)
      .eq("id", rawId)
      .eq("user_id", user.id)
      .select("id");

    if (error) return failure("Không thể cập nhật chi tiết công việc.");
    if (!data || data.length === 0) {
      revalidatePath("/");
      return failure(
        "Không thể hoàn tất thao tác. Công việc có thể đã bị xoá hoặc bạn chưa có quyền thực hiện.",
      );
    }

    if (dueValidation.dueAt) {
      warning = await syncAfterSave(supabase, user.id, rawId);
    } else if (existing?.google_event_id) {
      const removal = await removeTodoFromGoogleCalendarIfLinked(
        supabase,
        user.id,
        existing.google_event_id,
      );
      if (!removal.ok) warning = removal.error;
    }
  } catch {
    return failure("Không thể cập nhật chi tiết công việc.");
  }

  revalidatePath("/");
  return warning ? { ok: true, warning } : { ok: true };
}

export async function disconnectGoogleCalendar(): Promise<TodoActionResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return failure("Bạn cần đăng nhập để thay đổi cài đặt.");
    }

    const result = await disconnectGoogleCalendarForUser(supabase, user.id);
    if (!result.ok) return failure(result.error);
  } catch {
    return failure("Không thể ngắt liên kết Google Calendar.");
  }

  revalidatePath("/");
  return { ok: true };
}

export async function syncGoogleCalendarNow(): Promise<GoogleCalendarSyncResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, error: "Bạn cần đăng nhập để đồng bộ." };
    }

    const result = await syncTodosWithGoogleCalendar(supabase, user.id);
    if (!result.ok) {
      // Làm mới để giao diện phản ánh kết nối đã bị chuyển về chưa liên kết.
      revalidatePath("/");
      return {
        ok: false,
        error: result.error ?? "Không thể đồng bộ Google Calendar.",
      };
    }
    revalidatePath("/");
    return {
      ok: true,
      syncedCount: result.syncedCount,
      mode: result.mode,
    };
  } catch {
    return { ok: false, error: "Không thể đồng bộ Google Calendar." };
  }
}
