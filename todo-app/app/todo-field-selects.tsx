"use client";

import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TODO_CATEGORIES,
  TODO_PRIORITIES,
  TODO_STATUSES,
} from "@/lib/todos";

const selectClass =
  "block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60";

// Ba ô chọn Trạng thái / Ưu tiên / Danh mục dùng chung cho hộp thêm và chi tiết.
// Ưu tiên và danh mục có "Không chọn" (giá trị rỗng = null, D1).
export function TodoFieldSelects({
  idPrefix,
  status,
  priority,
  category,
  onStatusChange,
  onPriorityChange,
  onCategoryChange,
  disabled = false,
  withNames = false,
}: {
  idPrefix: string;
  status: string;
  priority: string;
  category: string;
  onStatusChange: (value: string) => void;
  onPriorityChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  disabled?: boolean;
  // true: gắn name để form gốc tự gửi (hộp thêm). Hộp chi tiết gửi qua FormData thủ công.
  withNames?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${idPrefix}-status`}
          className="text-xs font-semibold text-slate-700"
        >
          Trạng thái
        </label>
        <select
          id={`${idPrefix}-status`}
          name={withNames ? "status" : undefined}
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          disabled={disabled}
          className={selectClass}
        >
          {TODO_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${idPrefix}-priority`}
          className="text-xs font-semibold text-slate-700"
        >
          Ưu tiên
        </label>
        <select
          id={`${idPrefix}-priority`}
          name={withNames ? "priority" : undefined}
          value={priority}
          onChange={(event) => onPriorityChange(event.target.value)}
          disabled={disabled}
          className={selectClass}
        >
          <option value="">Không chọn</option>
          {TODO_PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {PRIORITY_LABELS[value]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${idPrefix}-category`}
          className="text-xs font-semibold text-slate-700"
        >
          Danh mục
        </label>
        <select
          id={`${idPrefix}-category`}
          name={withNames ? "category" : undefined}
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
          disabled={disabled}
          className={selectClass}
        >
          <option value="">Không chọn</option>
          {TODO_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
