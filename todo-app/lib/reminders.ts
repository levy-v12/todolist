// Nhắc nhở theo từng todo. Giá trị lưu ở todos.reminder_minutes:
// null = tắt, 0 = đúng giờ, n > 0 = nhắc trước n phút.
// Tệp này không phụ thuộc server nên dùng được cả ở component client.

export const REMINDER_OPTIONS = [
  { value: "", minutes: null, label: "Tắt" },
  { value: "0", minutes: 0, label: "Đúng giờ" },
  { value: "5", minutes: 5, label: "Trước 5 phút" },
  { value: "10", minutes: 10, label: "Trước 10 phút" },
  { value: "30", minutes: 30, label: "Trước 30 phút" },
  { value: "60", minutes: 60, label: "Trước 1 giờ" },
  { value: "1440", minutes: 1440, label: "Trước 1 ngày" },
] as const;

// Giới hạn của Google Calendar: nhắc nhở tối đa 4 tuần (40320 phút).
export const GOOGLE_REMINDER_MAX_MINUTES = 40320;

export type ReminderValidation =
  | { ok: true; minutes: number | null }
  | { ok: false; error: string };

// Giá trị từ form không đáng tin: chỉ nhận đúng các lựa chọn đã liệt kê.
export function validateReminderMinutes(input: unknown): ReminderValidation {
  if (input === null || input === undefined) return { ok: true, minutes: null };
  if (typeof input !== "string") {
    return { ok: false, error: "Cài đặt nhắc nhở không hợp lệ." };
  }
  const option = REMINDER_OPTIONS.find((item) => item.value === input.trim());
  if (!option) return { ok: false, error: "Cài đặt nhắc nhở không hợp lệ." };
  return { ok: true, minutes: option.minutes };
}

// Chuỗi dùng cho <select>: "" nghĩa là tắt.
export function reminderToFormValue(minutes?: number | null): string {
  return typeof minutes === "number" ? String(minutes) : "";
}

export function formatReminderLabel(minutes?: number | null): string {
  if (minutes === null || minutes === undefined) return "Tắt";
  const option = REMINDER_OPTIONS.find((item) => item.minutes === minutes);
  return option ? option.label : `Trước ${minutes} phút`;
}

export type GoogleReminders = {
  useDefault: false;
  overrides: { method: "popup"; minutes: number }[];
};

// Ánh xạ sang trường `reminders` của Google Calendar. Luôn useDefault=false để
// Google không tự thêm nhắc nhở mặc định. Giá trị không ánh xạ được (không phải
// số nguyên, ngoài 0..40320) thì gửi sự kiện không nhắc nhở; không sửa todo.
export function toGoogleReminders(minutes: unknown): GoogleReminders {
  if (
    typeof minutes === "number" &&
    Number.isInteger(minutes) &&
    minutes >= 0 &&
    minutes <= GOOGLE_REMINDER_MAX_MINUTES
  ) {
    return {
      useDefault: false,
      overrides: [{ method: "popup", minutes }],
    };
  }
  return { useDefault: false, overrides: [] };
}
