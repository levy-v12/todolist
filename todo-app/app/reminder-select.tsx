"use client";

import { REMINDER_OPTIONS } from "@/lib/reminders";

// Ô chọn nhắc nhở của Todo. Giá trị "" nghĩa là tắt. `legacyMinutes` là giá trị
// đang lưu nhưng không nằm trong danh sách lựa chọn: hiển thị để không bị mất.
export function ReminderSelect({
  id,
  name,
  value,
  onChange,
  disabled = false,
  legacyMinutes,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  legacyMinutes?: number | null;
}) {
  const isLegacy =
    typeof legacyMinutes === "number" &&
    !REMINDER_OPTIONS.some((option) => option.minutes === legacyMinutes);

  return (
    <select
      id={id}
      name={name}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className="block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      {REMINDER_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
      {isLegacy ? (
        <option value={String(legacyMinutes)}>
          {`Giá trị hiện tại (${legacyMinutes} phút)`}
        </option>
      ) : null}
    </select>
  );
}
