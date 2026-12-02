import { describe, expect, it } from "vitest";
import {
  validateCategory,
  validateDateRange,
  validatePriority,
  validateStartAt,
  validateStatus,
} from "@/lib/todos";

// TC-01: status / priority / category (BR-01..03, D1)
describe("validateStatus", () => {
  it.each(["todo", "in_progress", "completed"])("nhận %s", (value) => {
    expect(validateStatus(value)).toEqual({ ok: true, status: value });
  });

  it.each(["done", "TODO", "Todo", "In_Progress", " todo", "urgent"])(
    "từ chối %j (sai hoặc khác hoa thường)",
    (value) => {
      expect(validateStatus(value)).toEqual({
        ok: false,
        error: "Trạng thái không hợp lệ.",
      });
    },
  );

  it.each([null, undefined, ""])("rỗng %j: ok, status null (không gửi)", (v) => {
    expect(validateStatus(v)).toEqual({ ok: true, status: null });
  });

  it("không phải chuỗi: từ chối", () => {
    expect(validateStatus(1).ok).toBe(false);
    expect(validateStatus({}).ok).toBe(false);
  });
});

describe("validatePriority", () => {
  it.each(["low", "medium", "high"])("nhận %s", (value) => {
    expect(validatePriority(value)).toEqual({ ok: true, priority: value });
  });

  it.each(["urgent", "HIGH", "High", "cao"])("từ chối %j", (value) => {
    expect(validatePriority(value)).toEqual({
      ok: false,
      error: "Mức ưu tiên không hợp lệ.",
    });
  });

  it.each([null, undefined, ""])("D1: rỗng %j là null, không có mặc định", (v) => {
    expect(validatePriority(v)).toEqual({ ok: true, priority: null });
  });
});

describe("validateCategory", () => {
  it.each(["work", "personal", "study"])("nhận %s", (value) => {
    expect(validateCategory(value)).toEqual({ ok: true, category: value });
  });

  it.each(["hobby", "Work", "STUDY"])("từ chối %j", (value) => {
    expect(validateCategory(value)).toEqual({
      ok: false,
      error: "Danh mục không hợp lệ.",
    });
  });

  it.each([null, undefined, ""])("D1: rỗng %j là null, không có mặc định", (v) => {
    expect(validateCategory(v)).toEqual({ ok: true, category: null });
  });
});

// TC-02: start_at (BR-04, BR-05)
describe("validateStartAt", () => {
  it.each([null, undefined, "", "   "])("rỗng %j: null", (value) => {
    expect(validateStartAt(value)).toEqual({ ok: true, startAt: null });
  });

  it("hợp lệ: chuẩn hoá ISO UTC", () => {
    expect(validateStartAt("2026-12-05T08:30:00.000Z")).toEqual({
      ok: true,
      startAt: "2026-12-05T08:30:00.000Z",
    });
  });

  it("sai định dạng: từ chối với đúng câu chữ", () => {
    expect(validateStartAt("không phải ngày")).toEqual({
      ok: false,
      error: "Ngày bắt đầu không hợp lệ.",
    });
    expect(validateStartAt(123).ok).toBe(false);
  });
});

describe("validateDateRange", () => {
  const early = "2026-12-01T00:00:00.000Z";
  const late = "2026-12-02T00:00:00.000Z";

  it("bắt đầu sau hạn: từ chối", () => {
    expect(validateDateRange(late, early)).toEqual({
      ok: false,
      error: "Ngày bắt đầu phải trước hoặc bằng hạn.",
    });
  });

  it("bằng nhau được nhận", () => {
    expect(validateDateRange(early, early)).toEqual({ ok: true });
  });

  it("bắt đầu trước hạn được nhận", () => {
    expect(validateDateRange(early, late)).toEqual({ ok: true });
  });

  it("thiếu một trong hai thì bỏ qua", () => {
    expect(validateDateRange(late, null)).toEqual({ ok: true });
    expect(validateDateRange(null, early)).toEqual({ ok: true });
    expect(validateDateRange(null, null)).toEqual({ ok: true });
  });
});
