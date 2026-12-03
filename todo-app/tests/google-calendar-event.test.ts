import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  GoogleApiError,
  buildCalendarEventPayload,
  deleteGoogleCalendarEvent,
  googleEventIdForTodo,
  upsertGoogleCalendarEvent,
} from "@/lib/google-calendar";
import { installFetch, jsonResponse } from "./helpers/fake-supabase";

const TODO_ID = "3f2b8c1e-9a4d-4c55-8e0a-1b2c3d4e5f60";
const EVENT_ID = "3f2b8c1e9a4d4c558e0a1b2c3d4e5f60";
const TOKEN = "access-SECRET-xyz";

let delays: number[];

beforeEach(() => {
  delays = [];
  // Không chờ thật khi backoff.
  vi.spyOn(globalThis, "setTimeout").mockImplementation(((
    fn: () => void,
    ms?: number,
  ) => {
    delays.push(ms ?? 0);
    fn();
    return 0;
  }) as never);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("buildCalendarEventPayload: ánh xạ Todo -> sự kiện", () => {
  const base = { title: "Họp dự án", due_at: "2026-11-25T09:00:00.000Z" };

  it("tiêu đề khớp Todo, kể cả khi Todo đã xong (không thêm tiền tố)", () => {
    expect(buildCalendarEventPayload({ ...base, is_done: true }).summary).toBe(
      "Họp dự án",
    );
  });

  it("mô tả là văn bản thuần của nội dung Todo", () => {
    const payload = buildCalendarEventPayload({
      ...base,
      content: "<p>Chuẩn bị <strong>slide</strong></p><p>Mang laptop &amp; sạc</p>",
    });
    expect(payload.description).toBe("Chuẩn bị slide Mang laptop & sạc");
  });

  it("Todo không có mô tả: gửi chuỗi rỗng để PATCH xoá mô tả cũ", () => {
    expect(buildCalendarEventPayload(base).description).toBe("");
    expect(buildCalendarEventPayload({ ...base, content: null }).description).toBe("");
  });

  it("mô tả quá dài bị cắt ở giới hạn an toàn của Google", () => {
    const payload = buildCalendarEventPayload({
      ...base,
      content: `<p>${"a".repeat(9000)}</p>`,
    });
    expect(payload.description.length).toBe(8000);
  });

  it("bắt đầu đúng due_at, kết thúc sau 1 giờ, cùng múi giờ UTC", () => {
    const payload = buildCalendarEventPayload({
      ...base,
      due_at: "2026-12-31T23:30:00.000Z",
    });
    expect(payload.start).toEqual({
      dateTime: "2026-12-31T23:30:00.000Z",
      timeZone: "UTC",
    });
    // Qua nửa đêm: ngày kết thúc phải sang năm mới, không lệch.
    expect(payload.end).toEqual({
      dateTime: "2027-01-01T00:30:00.000Z",
      timeZone: "UTC",
    });
  });

  it("giữ đúng thời điểm khi due_at có offset khác UTC", () => {
    const payload = buildCalendarEventPayload({
      ...base,
      due_at: "2026-11-25T16:00:00+07:00",
    });
    expect(payload.start.dateTime).toBe("2026-11-25T09:00:00.000Z");
  });

  it("nhắc nhở của từng Todo được xử lý độc lập", () => {
    const off = buildCalendarEventPayload(base).reminders;
    const tenMin = buildCalendarEventPayload({ ...base, reminder_minutes: 10 }).reminders;
    const oneDay = buildCalendarEventPayload({ ...base, reminder_minutes: 1440 }).reminders;
    expect(off).toEqual({ useDefault: false, overrides: [] });
    expect(tenMin).toEqual({
      useDefault: false,
      overrides: [{ method: "popup", minutes: 10 }],
    });
    expect(oneDay.overrides).toEqual([{ method: "popup", minutes: 1440 }]);
  });

  it("nhắc nhở không ánh xạ được: gửi không nhắc nhở, không ném lỗi", () => {
    expect(
      buildCalendarEventPayload({ ...base, reminder_minutes: 50000 }).reminders,
    ).toEqual({ useDefault: false, overrides: [] });
  });

  it("có quy tắc lặp thì thêm recurrence", () => {
    const payload = buildCalendarEventPayload({
      ...base,
      repeat_rule: { enabled: true, frequency: "everyday" },
    });
    expect(payload.recurrence).toEqual(["RRULE:FREQ=DAILY"]);
  });
});

describe("googleEventIdForTodo", () => {
  it("suy ra id hợp lệ cho Google (chữ thường a-v, 0-9) từ UUID", () => {
    expect(googleEventIdForTodo(TODO_ID)).toBe(EVENT_ID);
    expect(googleEventIdForTodo(TODO_ID)).toMatch(/^[a-v0-9]{5,1024}$/);
  });

  it("không phải UUID thì không đặt id", () => {
    expect(googleEventIdForTodo("todo-1")).toBeNull();
    expect(googleEventIdForTodo(null)).toBeNull();
  });
});

describe("upsertGoogleCalendarEvent", () => {
  const todo = {
    id: TODO_ID,
    title: "Gặp khách",
    due_at: "2026-11-25T09:00:00.000Z",
    content: "<p>Mang hợp đồng</p>",
    reminder_minutes: 30,
  };

  it("chưa có sự kiện: POST một lần với đúng nội dung và id suy ra từ Todo", async () => {
    const { calls, mock } = installFetch(() =>
      jsonResponse(200, { id: EVENT_ID, htmlLink: "https://calendar.google.com/e" }),
    );
    vi.stubGlobal("fetch", mock);

    const result = await upsertGoogleCalendarEvent(TOKEN, todo);

    expect(result).toEqual({ eventId: EVENT_ID, htmlLink: "https://calendar.google.com/e" });
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe("POST");
    expect(calls[0].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(calls[0].body).toMatchObject({
      id: EVENT_ID,
      summary: "Gặp khách",
      description: "Mang hợp đồng",
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 30 }] },
    });
  });

  it("đã có sự kiện: PATCH đúng id, không POST (không tạo trùng)", async () => {
    const { calls, mock } = installFetch(() => jsonResponse(200, { id: "evt-9" }));
    vi.stubGlobal("fetch", mock);

    const result = await upsertGoogleCalendarEvent(TOKEN, {
      ...todo,
      google_event_id: "evt-9",
    });

    expect(result.eventId).toBe("evt-9");
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe("PATCH");
    expect(calls[0].url).toMatch(/\/events\/evt-9$/);
  });

  it.each([404, 410])(
    "PATCH gặp %i (sự kiện không còn): tạo sự kiện mới thay vì báo lỗi",
    async (status) => {
      const { calls, mock } = installFetch((call) =>
        call.method === "PATCH"
          ? jsonResponse(status, { error: { message: "Not Found" } })
          : jsonResponse(200, { id: EVENT_ID }),
      );
      vi.stubGlobal("fetch", mock);

      const result = await upsertGoogleCalendarEvent(TOKEN, {
        ...todo,
        google_event_id: "evt-from-other-account",
      });

      expect(result.eventId).toBe(EVENT_ID);
      expect(calls.map((c) => c.method)).toEqual(["PATCH", "POST"]);
    },
  );

  it("POST gặp 409 (sự kiện đã tạo ở lần trước): chuyển sang PATCH, không trùng", async () => {
    const { calls, mock } = installFetch((call) =>
      call.method === "POST"
        ? jsonResponse(409, { error: { message: "exists" } })
        : jsonResponse(200, { id: EVENT_ID }),
    );
    vi.stubGlobal("fetch", mock);

    const result = await upsertGoogleCalendarEvent(TOKEN, todo);

    expect(result.eventId).toBe(EVENT_ID);
    expect(calls.map((c) => c.method)).toEqual(["POST", "PATCH"]);
    expect(calls[1].url).toMatch(new RegExp(`/events/${EVENT_ID}$`));
  });

  it("Google không trả id: báo lỗi dữ liệu không hợp lệ", async () => {
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(200, {})).mock);
    await expect(upsertGoogleCalendarEvent(TOKEN, todo)).rejects.toMatchObject({
      kind: "invalid_response",
    });
  });

  it("400 từ Google: báo lỗi bị từ chối, không thử lại", async () => {
    const { calls, mock } = installFetch(() => jsonResponse(400, { error: { message: "bad" } }));
    vi.stubGlobal("fetch", mock);
    await expect(upsertGoogleCalendarEvent(TOKEN, todo)).rejects.toMatchObject({
      kind: "rejected",
      status: 400,
    });
    expect(calls).toHaveLength(1);
  });
});

describe("thử lại, timeout và giới hạn request", () => {
  const todo = { id: TODO_ID, title: "A", due_at: "2026-11-25T09:00:00.000Z" };

  it("429 rồi thành công: thử lại và tôn trọng Retry-After (có giới hạn)", async () => {
    const { calls, mock } = installFetch((_c, i) =>
      i === 0
        ? jsonResponse(429, {}, { "Retry-After": "2" })
        : jsonResponse(200, { id: EVENT_ID }),
    );
    vi.stubGlobal("fetch", mock);

    const result = await upsertGoogleCalendarEvent(TOKEN, todo);

    expect(result.eventId).toBe(EVENT_ID);
    expect(calls).toHaveLength(2);
    expect(delays).toEqual([2000]);
  });

  it("Retry-After quá lớn bị chặn ở mức tối đa 5 giây", async () => {
    const { mock } = installFetch((_c, i) =>
      i === 0
        ? jsonResponse(429, {}, { "Retry-After": "3600" })
        : jsonResponse(200, { id: EVENT_ID }),
    );
    vi.stubGlobal("fetch", mock);
    await upsertGoogleCalendarEvent(TOKEN, todo);
    expect(delays).toEqual([5000]);
  });

  it("429 kéo dài: dừng sau 3 lần gọi và báo rate_limited", async () => {
    const { calls, mock } = installFetch(() => jsonResponse(429, {}));
    vi.stubGlobal("fetch", mock);

    await expect(upsertGoogleCalendarEvent(TOKEN, todo)).rejects.toMatchObject({
      kind: "rate_limited",
      status: 429,
    });
    expect(calls).toHaveLength(3);
    // Backoff tăng dần giữa các lần thử.
    expect(delays).toEqual([500, 1000]);
  });

  it("403 rateLimitExceeded được coi là giới hạn request và thử lại", async () => {
    const { calls, mock } = installFetch((_c, i) =>
      i === 0
        ? jsonResponse(403, { error: { errors: [{ reason: "rateLimitExceeded" }] } })
        : jsonResponse(200, { id: EVENT_ID }),
    );
    vi.stubGlobal("fetch", mock);
    await upsertGoogleCalendarEvent(TOKEN, todo);
    expect(calls).toHaveLength(2);
  });

  it("403 do thiếu quyền không thử lại", async () => {
    const { calls, mock } = installFetch(() =>
      jsonResponse(403, { error: { errors: [{ reason: "forbidden" }] } }),
    );
    vi.stubGlobal("fetch", mock);
    await expect(upsertGoogleCalendarEvent(TOKEN, todo)).rejects.toMatchObject({
      kind: "rejected",
    });
    expect(calls).toHaveLength(1);
  });

  it("503 kéo dài: báo unavailable sau khi hết lượt thử", async () => {
    const { calls, mock } = installFetch(() => jsonResponse(503, {}));
    vi.stubGlobal("fetch", mock);
    await expect(upsertGoogleCalendarEvent(TOKEN, todo)).rejects.toMatchObject({
      kind: "unavailable",
      status: 503,
    });
    expect(calls).toHaveLength(3);
  });

  it("lỗi mạng rồi thành công: thử lại", async () => {
    const { calls, mock } = installFetch((_c, i) => {
      if (i === 0) throw new TypeError("fetch failed");
      return jsonResponse(200, { id: EVENT_ID });
    });
    vi.stubGlobal("fetch", mock);
    const result = await upsertGoogleCalendarEvent(TOKEN, todo);
    expect(result.eventId).toBe(EVENT_ID);
    expect(calls).toHaveLength(2);
  });

  it("timeout (AbortSignal.timeout) kéo dài: báo timeout, mỗi lần gọi có signal", async () => {
    const signals: (AbortSignal | undefined)[] = [];
    const mock = vi.fn(async (_url: unknown, init?: RequestInit) => {
      signals.push(init?.signal ?? undefined);
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    vi.stubGlobal("fetch", mock);

    await expect(upsertGoogleCalendarEvent(TOKEN, todo)).rejects.toMatchObject({
      kind: "timeout",
    });
    expect(mock).toHaveBeenCalledTimes(3);
    expect(signals.every((s) => s instanceof AbortSignal)).toBe(true);
  });

  it("lỗi mạng kéo dài: báo network", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("fetch failed");
    }));
    await expect(upsertGoogleCalendarEvent(TOKEN, todo)).rejects.toMatchObject({
      kind: "network",
    });
  });

  it("thông báo lỗi và log không chứa token hay nội dung phản hồi", async () => {
    vi.stubGlobal(
      "fetch",
      installFetch(() =>
        jsonResponse(500, { error: { message: `leak ${TOKEN} client-secret-abc` } }),
      ).mock,
    );
    const logs = vi.spyOn(console, "error");

    const error = await upsertGoogleCalendarEvent(TOKEN, todo).catch((e) => e);

    expect(error).toBeInstanceOf(GoogleApiError);
    const text = `${error.message} ${JSON.stringify(error)} ${logs.mock.calls.flat().join(" ")}`;
    expect(text).not.toContain(TOKEN);
    expect(text).not.toContain("client-secret-abc");
  });
});

describe("deleteGoogleCalendarEvent", () => {
  it.each([200, 204, 404, 410])("%i được coi là đã xoá", async (status) => {
    const { calls, mock } = installFetch(() => jsonResponse(status, {}));
    vi.stubGlobal("fetch", mock);
    await expect(deleteGoogleCalendarEvent(TOKEN, "evt-1")).resolves.toBeUndefined();
    expect(calls[0].method).toBe("DELETE");
  });

  it("lỗi 400 không bị bỏ qua mà được báo lên", async () => {
    vi.stubGlobal("fetch", installFetch(() => jsonResponse(400, {})).mock);
    await expect(deleteGoogleCalendarEvent(TOKEN, "evt-1")).rejects.toMatchObject({
      kind: "rejected",
    });
  });
});
