// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  GoogleCalendarConnectionInfo,
  TodoRecord,
} from "@/lib/todo-views";

const mockRefresh = vi.fn();
const mockDisconnect = vi.fn(async (): Promise<{ ok: boolean; error?: string }> => ({
  ok: true,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

vi.mock("@/app/actions", () => ({
  addTodo: vi.fn(async (prev: { successCount: number }) => ({
    successCount: prev.successCount + 1,
  })),
  setTodoDone: vi.fn(async () => ({ ok: true })),
  setTodoStatus: vi.fn(async () => ({ ok: true })),
  updateTodoTitle: vi.fn(async () => ({ ok: true })),
  deleteTodo: vi.fn(async () => ({ ok: true })),
  updateTodoDetails: vi.fn(async () => ({ ok: true })),
  disconnectGoogleCalendar: () => mockDisconnect(),
  syncGoogleCalendarNow: vi.fn(async () => ({ ok: true, syncedCount: 1 })),
}));

vi.mock("@/app/login/actions", () => ({
  signOut: vi.fn(async () => {}),
}));

import { TodoWorkspace } from "@/app/todo-workspace";
import { GOOGLE_CALENDAR_CHANNEL } from "@/lib/google-calendar-popup";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const TODAY_ISO = new Date().toISOString();

const TODOS: TodoRecord[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Thiết kế giao diện mới",
    is_done: false,
    created_at: TODAY_ISO,
    due_at: "2026-11-25T09:30:00.000Z",
    google_event_id: null,
    google_event_link: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    title: "Viết test cho trang chủ",
    is_done: true,
    created_at: TODAY_ISO,
    due_at: null,
    google_event_id: null,
    google_event_link: null,
  },
];

describe("TodoWorkspace", () => {
  it("hiển thị sidebar có thể thu gọn/mở rộng, top header và nút thêm note", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    const sidebar = screen.getByLabelText("Thanh điều hướng bên trái");
    expect(sidebar).toHaveAttribute("data-expanded", "true");

    const collapseBtn = screen.getByRole("button", {
      name: "Thu gọn sidebar",
    });
    fireEvent.click(collapseBtn);
    expect(sidebar).toHaveAttribute("data-expanded", "false");

    const expandBtn = screen.getByRole("button", {
      name: "Mở rộng sidebar",
    });
    fireEvent.click(expandBtn);
    expect(sidebar).toHaveAttribute("data-expanded", "true");

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Thêm note" }),
    ).toBeInTheDocument();
  });

  it("thanh trên không còn nút cài đặt, email, đăng xuất và nút đóng/mở thanh bên", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    const header = screen.getByRole("banner");
    expect(
      within(header).queryByRole("button", { name: /cài đặt/i }),
    ).not.toBeInTheDocument();
    expect(
      within(header).queryByText("nguoidung@example.com"),
    ).not.toBeInTheDocument();
    expect(
      within(header).queryByRole("button", { name: /Đăng xuất/i }),
    ).not.toBeInTheDocument();
    expect(
      within(header).queryByRole("button", { name: /thanh bên/i }),
    ).not.toBeInTheDocument();
    expect(header.querySelector("[aria-expanded]")).toBeNull();
  });

  it("bấm khối tài khoản ở sidebar mở menu có mục Đăng xuất, Escape hoặc bấm ra ngoài thì đóng", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    const sidebar = screen.getByLabelText("Thanh điều hướng bên trái");
    const accountBtn = within(sidebar).getByRole("button", {
      name: /nguoidung@example\.com/,
    });
    expect(accountBtn).toHaveAttribute("aria-haspopup", "menu");
    expect(accountBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(accountBtn);
    expect(accountBtn).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu");
    expect(
      within(menu).getByRole("menuitem", { name: "Đăng xuất" }),
    ).toHaveAttribute("type", "submit");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(accountBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(accountBtn);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("sidebar thu gọn vẫn bấm được avatar để mở menu tài khoản", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Thu gọn sidebar" }));
    const sidebar = screen.getByLabelText("Thanh điều hướng bên trái");
    expect(sidebar).toHaveAttribute("data-expanded", "false");
    fireEvent.click(
      within(sidebar).getByRole("button", { name: /nguoidung@example\.com/ }),
    );
    expect(
      within(screen.getByRole("menu")).getByRole("menuitem", {
        name: "Đăng xuất",
      }),
    ).toBeInTheDocument();
  });

  it("chuyển đổi qua lại giữa 4 chế độ hiển thị: Grid, List, Lịch, Tab", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    expect(
      screen.getByRole("list", { name: "Danh sách note dạng lưới" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(
      screen.getByRole("list", { name: "Danh sách note dạng danh sách" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lịch" }));
    expect(
      screen.getByRole("region", { name: "Lịch ghi chú theo tháng" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tab" }));
    const tablist = screen.getByRole("tablist", {
      name: "Phân loại ghi chú theo tab",
    });
    expect(tablist).toBeInTheDocument();

    const doneTab = within(tablist).getByRole("tab", { name: /Hoàn thành/i });
    fireEvent.click(doneTab);
    expect(doneTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Viết test cho trang chủ")).toBeInTheDocument();
    expect(
      screen.queryByText("Thiết kế giao diện mới"),
    ).not.toBeInTheDocument();
  });

  it("bấm nút Thêm note mở popup kích thước 800x800 với bộ công cụ typography, phím tắt, thêm ảnh và ô hẹn ngày giờ", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Thêm note" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog.innerHTML).toContain("800px");
    expect(within(dialog).getByLabelText("Tiêu đề note")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("toolbar", {
        name: "Thanh công cụ định dạng nội dung note",
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Kiểu khối & Heading"),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Kiểu chữ")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Cỡ chữ")).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Biến đổi chữ (Transform)"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "+ Thêm ảnh" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Hạn (tuỳ chọn)"),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Phím tắt" }));
    expect(within(dialog).getByText("Ctrl/Cmd + B")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Huỷ" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("mở chi tiết task hiển thị ngày giờ hẹn và ngày giờ tạo", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Chi tiết: Thiết kế giao diện mới" }),
    );
    const detailDialog = screen.getByRole("dialog", { name: "Chi tiết task" });
    expect(within(detailDialog).getByText("Hạn")).toBeInTheDocument();
    expect(within(detailDialog).getByText("Ngày giờ tạo")).toBeInTheDocument();
    expect(
      within(detailDialog).getByLabelText("Hạn (tuỳ chọn)"),
    ).toBeInTheDocument();
  });

  describe("Cài đặt: liên kết Google Calendar", () => {
    const notLinked: GoogleCalendarConnectionInfo = {
      enabled: false,
      googleEmail: null,
      hasOAuthConfig: true,
      needsReauth: false,
    };
    const linked: GoogleCalendarConnectionInfo = {
      enabled: true,
      googleEmail: "nguoidung@gmail.com",
      hasOAuthConfig: true,
      needsReauth: false,
    };

    function openSettings(googleConnection: GoogleCalendarConnectionInfo) {
      render(
        <TodoWorkspace
          initialTodos={TODOS}
          userEmail="nguoidung@example.com"
          googleConnection={googleConnection}
        />,
      );
      fireEvent.click(screen.getByRole("button", { name: "Cài đặt" }));
      const dialog = screen.getByRole("dialog", { name: "Cài đặt" });
      const toggle = within(dialog).getByRole("switch", {
        name: "Liên kết Google Calendar",
      });
      return { dialog, toggle };
    }

    function stubPopup(closed = false) {
      const popup = { closed, close: vi.fn() };
      const open = vi.fn<(url: string) => typeof popup>(() => popup);
      vi.stubGlobal("open", open);
      return { popup, open };
    }

    function postFromPopup(data: Record<string, unknown>) {
      window.dispatchEvent(
        new MessageEvent("message", { data, origin: window.location.origin }),
      );
    }

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    });

    it("hiển thị mục Liên kết Google Calendar; chưa liên kết thì toggle tắt", () => {
      const { dialog, toggle } = openSettings(notLinked);
      expect(
        within(dialog).getByText("Liên kết Google Calendar"),
      ).toBeInTheDocument();
      expect(toggle).toHaveAttribute("aria-checked", "false");
      expect(within(dialog).getByText(/Chưa liên kết/)).toBeInTheDocument();
    });

    it("đã liên kết thì toggle bật và hiển thị email, phản ánh trạng thái server", () => {
      const { dialog, toggle } = openSettings(linked);
      expect(toggle).toHaveAttribute("aria-checked", "true");
      expect(
        within(dialog).getByText(/nguoidung@gmail\.com/),
      ).toBeInTheDocument();
    });

    it("không còn chế độ xem trước/demo ở giao diện", () => {
      const { dialog, toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      expect(screen.queryByText(/xem trước/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
      expect(dialog).toBeInTheDocument();
    });

    it("bật toggle mở cửa sổ liên kết; bấm Tiếp tục với Google mở popup tới route connect", () => {
      const { open } = stubPopup();
      const { toggle } = openSettings(notLinked);

      fireEvent.click(toggle);
      const connectWindow = screen.getByRole("dialog", {
        name: "Cửa sổ liên kết Google Calendar",
      });
      expect(
        within(connectWindow).getByText(/1 task đã đặt ngày giờ/i),
      ).toBeInTheDocument();
      // Bật toggle chưa gọi ngắt liên kết và toggle chưa đổi trạng thái.
      expect(mockDisconnect).not.toHaveBeenCalled();
      expect(toggle).toHaveAttribute("aria-checked", "false");

      fireEvent.click(
        within(connectWindow).getByRole("button", {
          name: "Tiếp tục với Google",
        }),
      );
      expect(open).toHaveBeenCalledTimes(1);
      expect(open.mock.calls[0][0]).toBe("/api/google-calendar/connect");
    });

    it("cấp quyền thành công: đóng cửa sổ, làm mới dữ liệu server và báo thành công", async () => {
      stubPopup();
      const { dialog, toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      fireEvent.click(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      );

      postFromPopup({
        type: "google-calendar-connected",
        email: "nguoidung@gmail.com",
        syncedCount: 1,
      });

      await waitFor(() => {
        expect(mockRefresh).toHaveBeenCalled();
      });
      expect(
        screen.queryByRole("dialog", { name: "Cửa sổ liên kết Google Calendar" }),
      ).not.toBeInTheDocument();
      expect(
        within(dialog).getByText(/Liên kết thành công \(nguoidung@gmail\.com\)/),
      ).toBeInTheDocument();
    });

    it("từ chối hoặc lỗi cấp quyền: hiện thông báo, toggle vẫn tắt, không làm mới trạng thái liên kết", async () => {
      stubPopup();
      const { toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      fireEvent.click(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      );

      postFromPopup({
        type: "google-calendar-error",
        error: "Bạn đã từ chối hoặc huỷ cấp quyền Google Calendar.",
      });

      expect(
        await screen.findByText(/từ chối hoặc huỷ cấp quyền/),
      ).toBeInTheDocument();
      expect(toggle).toHaveAttribute("aria-checked", "false");
      expect(mockRefresh).not.toHaveBeenCalled();
      // Vẫn dùng được Todo: nút bên dưới còn bấm được.
      expect(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      ).toBeEnabled();
    });

    // BroadcastChannel giả: mọi kênh cùng tên nhận tin của nhau (như trình duyệt).
    function stubBroadcastChannel() {
      const channels: FakeChannel[] = [];
      class FakeChannel {
        onmessage: ((event: MessageEvent) => void) | null = null;
        closed = false;
        constructor(public name: string) {
          channels.push(this);
        }
        postMessage(data: unknown) {
          for (const c of channels) {
            if (c !== this && !c.closed && c.name === this.name) {
              c.onmessage?.(new MessageEvent("message", { data }));
            }
          }
        }
        close() {
          this.closed = true;
        }
      }
      vi.stubGlobal("BroadcastChannel", FakeChannel);
      return {
        channels,
        sendFromPopup(data: Record<string, unknown>) {
          // Trang popup mở kênh riêng rồi phát.
          const sender = new FakeChannel(GOOGLE_CALENDAR_CHANNEL);
          sender.postMessage(data);
          sender.close();
        },
      };
    }

    it("popup.closed trả true (COOP tách nhóm): không báo 'đã đóng cửa sổ', vẫn chờ và cho mở lại hoặc huỷ", async () => {
      vi.useFakeTimers();
      const { popup, open } = stubPopup(true);
      const { toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      fireEvent.click(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
      });

      expect(
        screen.queryByText(/đã đóng cửa sổ cấp quyền Google/i),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(toggle).toHaveAttribute("aria-checked", "false");
      // Đang chờ nhưng không kẹt: mở lại được popup.
      const reopen = screen.getByRole("button", {
        name: "Mở lại cửa sổ cấp quyền Google",
      });
      expect(reopen).toBeEnabled();
      fireEvent.click(reopen);
      expect(open).toHaveBeenCalledTimes(2);
      expect(open.mock.calls[1][0]).toBe("/api/google-calendar/connect");
      // ... hoặc huỷ được.
      fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
      expect(
        screen.queryByRole("dialog", { name: "Cửa sổ liên kết Google Calendar" }),
      ).not.toBeInTheDocument();
      expect(popup.close).toHaveBeenCalled();
    });

    it("kết quả thành công tới qua BroadcastChannel (opener null): báo thành công, làm mới dữ liệu", async () => {
      stubPopup(true);
      const bc = stubBroadcastChannel();
      const { dialog, toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      fireEvent.click(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      );

      act(() => {
        bc.sendFromPopup({
          type: "google-calendar-connected",
          email: "nguoidung@gmail.com",
          syncedCount: 2,
        });
      });

      await waitFor(() => {
        expect(mockRefresh).toHaveBeenCalledTimes(1);
      });
      expect(
        screen.queryByRole("dialog", { name: "Cửa sổ liên kết Google Calendar" }),
      ).not.toBeInTheDocument();
      expect(
        within(dialog).getByText(/Liên kết thành công \(nguoidung@gmail\.com\)/),
      ).toBeInTheDocument();
    });

    it("kết quả lỗi tới qua BroadcastChannel: hiện đúng thông báo, toggle vẫn tắt", async () => {
      stubPopup(true);
      const bc = stubBroadcastChannel();
      const { toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      fireEvent.click(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      );

      act(() => {
        bc.sendFromPopup({
          type: "google-calendar-error",
          error: "Bạn đã từ chối hoặc huỷ cấp quyền Google Calendar.",
        });
      });

      expect(
        await screen.findByText(/từ chối hoặc huỷ cấp quyền/),
      ).toBeInTheDocument();
      expect(toggle).toHaveAttribute("aria-checked", "false");
      expect(mockRefresh).not.toHaveBeenCalled();
    });

    it("kết quả tới qua cả postMessage và BroadcastChannel: chỉ xử lý một lần", async () => {
      stubPopup();
      const bc = stubBroadcastChannel();
      const { toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      fireEvent.click(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      );
      const data = {
        type: "google-calendar-connected",
        email: "nguoidung@gmail.com",
        syncedCount: 1,
      };

      act(() => {
        postFromPopup(data);
        bc.sendFromPopup(data);
        bc.sendFromPopup(data);
      });

      await waitFor(() => {
        expect(mockRefresh).toHaveBeenCalledTimes(1);
      });
      expect(
        screen.getAllByText(/Liên kết thành công \(nguoidung@gmail\.com\)/),
      ).toHaveLength(1);
    });

    it("đóng cửa sổ liên kết: đóng BroadcastChannel của cửa sổ chính", () => {
      stubPopup();
      const bc = stubBroadcastChannel();
      const { toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      const listening = bc.channels.filter((c) => !c.closed);
      expect(listening.length).toBeGreaterThan(0);
      fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
      expect(listening.every((c) => c.closed)).toBe(true);
    });

    it("tin nhắn từ origin khác bị bỏ qua", async () => {
      stubPopup();
      const { toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "google-calendar-connected", email: "x@y.z" },
          origin: "https://evil.example",
        }),
      );
      expect(mockRefresh).not.toHaveBeenCalled();
      expect(
        screen.getByRole("dialog", { name: "Cửa sổ liên kết Google Calendar" }),
      ).toBeInTheDocument();
    });

    it("trình duyệt chặn popup: báo lỗi dễ hiểu", () => {
      vi.stubGlobal("open", vi.fn(() => null));
      const { toggle } = openSettings(notLinked);
      fireEvent.click(toggle);
      fireEvent.click(
        screen.getByRole("button", { name: "Tiếp tục với Google" }),
      );
      expect(screen.getByRole("alert")).toHaveTextContent(/chặn cửa sổ bật lên/);
    });

    it("server chưa cấu hình Google OAuth: báo rõ, không có nút liên kết, toggle vẫn tắt", () => {
      const open = vi.fn();
      vi.stubGlobal("open", open);
      const { toggle } = openSettings({ ...notLinked, hasOAuthConfig: false });

      fireEvent.click(toggle);

      const connectWindow = screen.getByRole("dialog", {
        name: "Cửa sổ liên kết Google Calendar",
      });
      expect(
        within(connectWindow).getByText(/Chưa cấu hình biến môi trường Google OAuth/),
      ).toBeInTheDocument();
      expect(
        within(connectWindow).queryByRole("button", { name: /Tiếp tục với Google/ }),
      ).not.toBeInTheDocument();
      expect(open).not.toHaveBeenCalled();
      expect(toggle).toHaveAttribute("aria-checked", "false");
    });

    it("tắt toggle: gọi ngắt liên kết rồi làm mới trạng thái từ server", async () => {
      const { dialog, toggle } = openSettings(linked);

      fireEvent.click(toggle);

      await waitFor(() => {
        expect(mockDisconnect).toHaveBeenCalledTimes(1);
      });
      await waitFor(() => {
        expect(mockRefresh).toHaveBeenCalled();
      });
      expect(
        within(dialog).getByText("Đã tắt liên kết Google Calendar."),
      ).toBeInTheDocument();
      // Không mở cửa sổ cấp quyền khi tắt.
      expect(
        screen.queryByRole("dialog", { name: "Cửa sổ liên kết Google Calendar" }),
      ).not.toBeInTheDocument();
    });

    it("tắt toggle thất bại: hiện lỗi và toggle vẫn phản ánh trạng thái server (bật)", async () => {
      mockDisconnect.mockResolvedValueOnce({
        ok: false,
        error: "Không thể ngắt liên kết Google Calendar.",
      });
      const { dialog, toggle } = openSettings(linked);

      fireEvent.click(toggle);

      expect(
        await within(dialog).findByText("Không thể ngắt liên kết Google Calendar."),
      ).toBeInTheDocument();
      expect(toggle).toHaveAttribute("aria-checked", "true");
    });

    it("quyền bị thu hồi: toggle tắt kèm lời nhắc liên kết lại", () => {
      const { dialog, toggle } = openSettings({ ...notLinked, needsReauth: true });
      expect(toggle).toHaveAttribute("aria-checked", "false");
      expect(
        within(dialog).getByText(/đã hết hạn hoặc bị thu hồi/),
      ).toBeInTheDocument();
    });
  });

  describe("nhắc nhở theo từng Todo", () => {
    it("form tạo có ô Nhắc nhở với 7 lựa chọn tiếng Việt, mặc định Tắt", () => {
      render(
        <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
      );
      fireEvent.click(screen.getByRole("button", { name: "Thêm note" }));
      const dialog = screen.getByRole("dialog");

      const select = within(dialog).getByLabelText(
        "Nhắc nhở (Google Calendar)",
      ) as HTMLSelectElement;
      expect(select.name).toBe("reminder_minutes");
      expect(select.value).toBe("");
      expect(
        Array.from(select.options).map((option) => option.textContent),
      ).toEqual([
        "Tắt",
        "Đúng giờ",
        "Trước 5 phút",
        "Trước 10 phút",
        "Trước 30 phút",
        "Trước 1 giờ",
        "Trước 1 ngày",
      ]);
    });

    it("màn chi tiết hiển thị nhắc nhở đang lưu và chỉ gửi khi người dùng đổi", async () => {
      render(
        <TodoWorkspace
          initialTodos={[{ ...TODOS[0], reminder_minutes: 30 }, TODOS[1]]}
          userEmail="nguoidung@example.com"
        />,
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Chi tiết: Thiết kế giao diện mới" }),
      );
      const dialog = screen.getByRole("dialog", { name: "Chi tiết task" });
      const select = within(dialog).getByLabelText(
        "Nhắc nhở (Google Calendar)",
      ) as HTMLSelectElement;
      expect(select.value).toBe("30");

      const { updateTodoDetails } = await import("@/app/actions");
      const save = within(dialog).getByRole("button", { name: "Lưu chi tiết" });

      fireEvent.click(save);
      await waitFor(() => expect(updateTodoDetails).toHaveBeenCalledTimes(1));
      const sentForms = () =>
        (vi.mocked(updateTodoDetails).mock.calls as unknown[][]).map(
          (call) => call[0] as FormData,
        );
      const unchanged = sentForms()[0];
      expect(unchanged.has("reminder_minutes")).toBe(false);

      fireEvent.change(select, { target: { value: "1440" } });
      fireEvent.click(save);
      await waitFor(() => expect(updateTodoDetails).toHaveBeenCalledTimes(2));
      const changed = sentForms()[1];
      expect(changed.get("reminder_minutes")).toBe("1440");
    });

    it("giá trị nhắc nhở ngoài danh sách vẫn hiển thị, không bị đổi âm thầm", () => {
      render(
        <TodoWorkspace
          initialTodos={[{ ...TODOS[0], reminder_minutes: 45 }, TODOS[1]]}
          userEmail="nguoidung@example.com"
        />,
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Chi tiết: Thiết kế giao diện mới" }),
      );
      const select = within(
        screen.getByRole("dialog", { name: "Chi tiết task" }),
      ).getByLabelText("Nhắc nhở (Google Calendar)") as HTMLSelectElement;
      expect(select.value).toBe("45");
    });
  });

  it("lọc note theo thanh tìm kiếm trên top header và bộ lọc sidebar", () => {
    render(
      <TodoWorkspace initialTodos={TODOS} userEmail="nguoidung@example.com" />,
    );

    const searchInput = screen.getByLabelText("Tìm kiếm note");
    fireEvent.change(searchInput, { target: { value: "giao diện" } });
    expect(screen.getByText("Thiết kế giao diện mới")).toBeInTheDocument();
    expect(
      screen.queryByText("Viết test cho trang chủ"),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Xoá từ khoá tìm kiếm" }),
    );
    expect(screen.getByText("Viết test cho trang chủ")).toBeInTheDocument();

    // TASK-004: sidebar không còn "Đang làm"; lọc trạng thái nằm ở thanh công cụ.
    fireEvent.change(screen.getByLabelText("Trạng thái"), {
      target: { value: "todo" },
    });
    expect(screen.getByText("Thiết kế giao diện mới")).toBeInTheDocument();
    expect(
      screen.queryByText("Viết test cho trang chủ"),
    ).not.toBeInTheDocument();
  });
});
