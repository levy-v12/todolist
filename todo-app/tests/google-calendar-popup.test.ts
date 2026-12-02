// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import {
  GOOGLE_CALENDAR_CHANNEL,
  renderPopupHtml,
} from "@/lib/google-calendar-popup";

// Chạy đoạn <script> của trang popup với window và BroadcastChannel giả.
function runPopupScript(
  html: string,
  win: Record<string, unknown>,
  Channel: unknown,
) {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  expect(match).not.toBeNull();
  new Function("window", "BroadcastChannel", match![1])(win, Channel);
}

function makeChannel() {
  const instances: { name: string; post: ReturnType<typeof vi.fn> }[] = [];
  const Channel = vi.fn(function (this: unknown, name: string) {
    const inst = { name, post: vi.fn(), close: vi.fn() };
    instances.push(inst);
    return {
      postMessage: inst.post,
      close: inst.close,
    };
  });
  return { Channel, instances };
}

describe("renderPopupHtml: kênh trả kết quả", () => {
  const payload = { ok: true, email: "a@b.c", syncedCount: 3 };

  it("opener null (COOP): vẫn phát qua BroadcastChannel đúng tên kênh, rồi thử đóng cửa sổ", () => {
    const { Channel, instances } = makeChannel();
    const win = {
      opener: null,
      close: vi.fn(),
      location: { origin: "http://localhost" },
    };
    runPopupScript(renderPopupHtml(payload), win, Channel);

    expect(instances).toHaveLength(1);
    expect(instances[0].name).toBe(GOOGLE_CALENDAR_CHANNEL);
    expect(instances[0].post).toHaveBeenCalledTimes(1);
    expect(instances[0].post.mock.calls[0][0]).toEqual({
      type: "google-calendar-connected",
      email: "a@b.c",
      syncedCount: 3,
      error: null,
      warning: null,
    });
    expect(win.close).toHaveBeenCalled();
  });

  it("còn opener: gửi cả postMessage lẫn BroadcastChannel", () => {
    const { Channel, instances } = makeChannel();
    const postMessage = vi.fn();
    const win = {
      opener: { closed: false, postMessage },
      close: vi.fn(),
      location: { origin: "http://localhost" },
    };
    runPopupScript(
      renderPopupHtml({ ok: false, error: "Lỗi X" }),
      win,
      Channel,
    );
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: "google-calendar-error", error: "Lỗi X" }),
      "http://localhost",
    );
    expect(instances[0].post).toHaveBeenCalledTimes(1);
  });

  it("window.close ném lỗi hoặc không có BroadcastChannel: không làm hỏng script", () => {
    const win = {
      opener: null,
      close: vi.fn(() => {
        throw new Error("blocked");
      }),
      location: { origin: "http://localhost" },
    };
    expect(() =>
      runPopupScript(renderPopupHtml(payload), win, undefined),
    ).not.toThrow();
  });

  it("nội dung trang nói người dùng có thể đóng cửa sổ; payload không chứa token", () => {
    const html = renderPopupHtml({ ...payload, ok: true });
    expect(html).toMatch(/có thể đóng cửa sổ này/);
    expect(html).not.toMatch(/token/i);
  });
});
