import { describe, expect, it } from "vitest";
import {
  REMINDER_OPTIONS,
  formatReminderLabel,
  reminderToFormValue,
  toGoogleReminders,
  validateReminderMinutes,
} from "@/lib/reminders";

describe("validateReminderMinutes", () => {
  it("không gửi hoặc gửi rỗng nghĩa là tắt nhắc nhở", () => {
    expect(validateReminderMinutes(null)).toEqual({ ok: true, minutes: null });
    expect(validateReminderMinutes(undefined)).toEqual({ ok: true, minutes: null });
    expect(validateReminderMinutes("")).toEqual({ ok: true, minutes: null });
  });

  it.each([
    ["0", 0],
    ["5", 5],
    ["10", 10],
    ["30", 30],
    ["60", 60],
    ["1440", 1440],
  ])("nhận lựa chọn %s phút", (raw, minutes) => {
    expect(validateReminderMinutes(raw)).toEqual({ ok: true, minutes });
  });

  it.each(["7", "-5", "1.5", "abc", "99999", "1e3"])(
    "từ chối giá trị ngoài danh sách %j",
    (raw) => {
      expect(validateReminderMinutes(raw).ok).toBe(false);
    },
  );

  it("bỏ khoảng trắng hai đầu", () => {
    expect(validateReminderMinutes(" 5 ")).toEqual({ ok: true, minutes: 5 });
  });

  it("từ chối giá trị không phải chuỗi", () => {
    expect(validateReminderMinutes(5).ok).toBe(false);
    expect(validateReminderMinutes(new File(["x"], "x")).ok).toBe(false);
  });
});

describe("nhãn tiếng Việt", () => {
  it("có đủ 7 lựa chọn theo yêu cầu", () => {
    expect(REMINDER_OPTIONS.map((o) => o.label)).toEqual([
      "Tắt",
      "Đúng giờ",
      "Trước 5 phút",
      "Trước 10 phút",
      "Trước 30 phút",
      "Trước 1 giờ",
      "Trước 1 ngày",
    ]);
  });

  it("formatReminderLabel và reminderToFormValue", () => {
    expect(formatReminderLabel(null)).toBe("Tắt");
    expect(formatReminderLabel(0)).toBe("Đúng giờ");
    expect(formatReminderLabel(45)).toBe("Trước 45 phút");
    expect(reminderToFormValue(null)).toBe("");
    expect(reminderToFormValue(undefined)).toBe("");
    expect(reminderToFormValue(0)).toBe("0");
    expect(reminderToFormValue(1440)).toBe("1440");
  });
});

describe("toGoogleReminders: ánh xạ nhắc nhở sang Google Calendar", () => {
  it("tắt (null/undefined): useDefault=false và không có override", () => {
    const off = { useDefault: false, overrides: [] };
    expect(toGoogleReminders(null)).toEqual(off);
    expect(toGoogleReminders(undefined)).toEqual(off);
  });

  it.each([0, 5, 10, 30, 60, 1440, 40320])(
    "%i phút: một override popup đúng số phút",
    (minutes) => {
      expect(toGoogleReminders(minutes)).toEqual({
        useDefault: false,
        overrides: [{ method: "popup", minutes }],
      });
    },
  );

  it.each([-1, 40321, 1.5, Number.NaN, Infinity, "30", {}, true])(
    "giá trị không ánh xạ được (%j): gửi không nhắc nhở thay vì đoán",
    (value) => {
      expect(toGoogleReminders(value)).toEqual({
        useDefault: false,
        overrides: [],
      });
    },
  );
});
