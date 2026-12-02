// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoRecord } from "@/lib/todo-views";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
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
  disconnectGoogleCalendar: vi.fn(async () => ({ ok: true })),
  syncGoogleCalendarNow: vi.fn(async () => ({ ok: true, syncedCount: 0 })),
}));

vi.mock("@/app/login/actions", () => ({
  signOut: vi.fn(async () => {}),
}));

import { addTodo, setTodoStatus, updateTodoDetails } from "@/app/actions";
import { TodoWorkspace } from "@/app/todo-workspace";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// Neo ở 12:00 hôm nay (giờ địa phương) để ngày tạo (-n giây) không vượt qua nửa đêm.
const NOW = new Date().setHours(12, 0, 0, 0);
const iso = (offsetMs: number) => new Date(NOW + offsetMs).toISOString();
const DAY = 24 * 3600 * 1000;

const mk = (n: number, extra: Partial<TodoRecord>): TodoRecord => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  title: `Việc số ${n}`,
  is_done: false,
  created_at: iso(-n * 1000),
  ...extra,
});

// 1: cần làm, không ưu tiên/danh mục, quá hạn
// 2: đang làm, Cao, Học tập, có bắt đầu + hạn tương lai
// 3: hoàn thành, Thấp, Công việc, hạn đã qua (không quá hạn vì đã xong)
// 4: đang làm, Trung bình
const TODOS: TodoRecord[] = [
  mk(1, { status: "todo", due_at: iso(-2 * DAY) }),
  mk(2, {
    status: "in_progress",
    priority: "high",
    category: "study",
    start_at: iso(1 * DAY),
    due_at: iso(3 * DAY),
  }),
  mk(3, {
    status: "completed",
    is_done: true,
    priority: "low",
    category: "work",
    due_at: iso(-5 * DAY),
  }),
  mk(4, { status: "in_progress", priority: "medium" }),
];

function renderWorkspace(todos: TodoRecord[] = TODOS) {
  return render(
    <TodoWorkspace initialTodos={todos} userEmail="nguoidung@example.com" />,
  );
}

const card = (title: string) =>
  screen.getByText(title).closest("li") as HTMLElement;
const statCard = (name: string) => screen.getByRole("group", { name });
const visibleTitles = () =>
  screen.queryAllByText(/^Việc số \d$/).map((el) => el.textContent);

// TC-11 (AC-01, AC-02)
describe("hộp Thêm note và Chi tiết có ô mới (TC-11)", () => {
  it("hộp thêm: có đủ ô, mặc định Cần làm, ưu tiên/danh mục 'Không chọn'", () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Thêm note" }));
    const dialog = screen.getByRole("dialog");

    const status = within(dialog).getByLabelText("Trạng thái") as HTMLSelectElement;
    const priority = within(dialog).getByLabelText("Ưu tiên") as HTMLSelectElement;
    const category = within(dialog).getByLabelText("Danh mục") as HTMLSelectElement;
    expect(status.value).toBe("todo");
    expect(Array.from(status.options).map((o) => o.textContent)).toEqual([
      "Cần làm",
      "Đang làm",
      "Hoàn thành",
    ]);
    expect(priority.value).toBe("");
    expect(Array.from(priority.options).map((o) => o.textContent)).toEqual([
      "Không chọn",
      "Thấp",
      "Trung bình",
      "Cao",
    ]);
    expect(category.value).toBe("");
    expect(Array.from(category.options).map((o) => o.textContent)).toEqual([
      "Không chọn",
      "Công việc",
      "Cá nhân",
      "Học tập",
    ]);
    expect(within(dialog).getByLabelText("Ngày bắt đầu (tuỳ chọn)")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Hạn (tuỳ chọn)")).toBeInTheDocument();
  });

  it("hộp thêm: lưu chỉ với tiêu đề gửi status todo, priority/category/start_at rỗng (AC-01)", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Thêm note" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Tiêu đề note"), {
      target: { value: "Việc mới" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu note" }));

    await waitFor(() => expect(addTodo).toHaveBeenCalledTimes(1));
    const sent = vi.mocked(addTodo).mock.calls[0][1] as FormData;
    expect(sent.get("title")).toBe("Việc mới");
    expect(sent.get("status")).toBe("todo");
    expect(sent.get("priority")).toBe("");
    expect(sent.get("category")).toBe("");
    expect(sent.get("start_at")).toBe("");
  });

  it("hộp thêm: chọn Đang làm / Cao / Học tập thì gửi đúng (AC-02)", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Thêm note" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Tiêu đề note"), {
      target: { value: "X" },
    });
    fireEvent.change(within(dialog).getByLabelText("Trạng thái"), {
      target: { value: "in_progress" },
    });
    fireEvent.change(within(dialog).getByLabelText("Ưu tiên"), {
      target: { value: "high" },
    });
    fireEvent.change(within(dialog).getByLabelText("Danh mục"), {
      target: { value: "study" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu note" }));

    await waitFor(() => expect(addTodo).toHaveBeenCalledTimes(1));
    const sent = vi.mocked(addTodo).mock.calls[0][1] as FormData;
    expect(sent.get("status")).toBe("in_progress");
    expect(sent.get("priority")).toBe("high");
    expect(sent.get("category")).toBe("study");
  });

  it("thẻ: hiện nhãn trạng thái, ưu tiên, danh mục, Bắt đầu, Hạn", () => {
    renderWorkspace();
    const el = within(card("Việc số 2"));
    expect(el.getByText("Đang làm")).toBeInTheDocument();
    expect(el.getByText("Cao")).toBeInTheDocument();
    expect(el.getByText("Học tập")).toBeInTheDocument();
    expect(el.getByText(/^Bắt đầu: \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeInTheDocument();
    expect(el.getByText(/^Hạn: \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeInTheDocument();
    expect(el.queryByText("Quá hạn")).not.toBeInTheDocument();
  });

  it("D1 / AC-01: việc không ưu tiên/danh mục có nhãn Cần làm, không có nhãn ưu tiên hay danh mục", () => {
    renderWorkspace([mk(1, { status: "todo" })]);
    const el = within(card("Việc số 1"));
    expect(el.getByText("Cần làm")).toBeInTheDocument();
    for (const text of ["Thấp", "Trung bình", "Cao", "Công việc", "Cá nhân", "Học tập"]) {
      expect(el.queryByText(text)).not.toBeInTheDocument();
    }
    expect(el.queryByText(/^Bắt đầu:/)).not.toBeInTheDocument();
    expect(el.queryByText(/^Hạn:/)).not.toBeInTheDocument();
    expect(el.getByText(/^Tạo: /)).toBeInTheDocument();
  });

  it("dòng cũ chưa có cột status: suy ra từ is_done", () => {
    renderWorkspace([mk(1, { is_done: true }), mk(2, { is_done: false })]);
    expect(within(card("Việc số 1")).getByText("Hoàn thành")).toBeInTheDocument();
    expect(within(card("Việc số 2")).getByText("Cần làm")).toBeInTheDocument();
  });

  it("chi tiết: điền sẵn trạng thái/ưu tiên/danh mục/bắt đầu và gửi đủ khi lưu", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Chi tiết: Việc số 2" }));
    const dialog = screen.getByRole("dialog", { name: "Chi tiết task" });
    expect((within(dialog).getByLabelText("Trạng thái") as HTMLSelectElement).value).toBe("in_progress");
    expect((within(dialog).getByLabelText("Ưu tiên") as HTMLSelectElement).value).toBe("high");
    expect((within(dialog).getByLabelText("Danh mục") as HTMLSelectElement).value).toBe("study");
    expect(
      (within(dialog).getByLabelText("Ngày bắt đầu (tuỳ chọn)") as HTMLInputElement).value,
    ).not.toBe("");

    fireEvent.change(within(dialog).getByLabelText("Ưu tiên"), {
      target: { value: "" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu chi tiết" }));
    await waitFor(() => expect(updateTodoDetails).toHaveBeenCalledTimes(1));
    const sent = vi.mocked(updateTodoDetails).mock.calls[0][0] as FormData;
    expect(sent.get("status")).toBe("in_progress");
    expect(sent.get("priority")).toBe("");
    expect(sent.get("category")).toBe("study");
    expect(sent.get("start_at")).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

// TC-12 (AC-04, AC-05)
describe("checkbox đổi trạng thái (TC-12)", () => {
  it("tick gọi setTodoStatus completed", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("checkbox", { name: "Đã xong: Việc số 2" }));
    await waitFor(() => expect(setTodoStatus).toHaveBeenCalledTimes(1));
    const sent = vi.mocked(setTodoStatus).mock.calls[0][0] as FormData;
    expect(sent.get("status")).toBe("completed");
    expect(sent.get("id")).toBe(TODOS[1].id);
  });

  it("bỏ tick việc đã hoàn thành gọi setTodoStatus todo (Cần làm)", async () => {
    renderWorkspace();
    const box = screen.getByRole("checkbox", { name: "Đã xong: Việc số 3" });
    expect(box).toBeChecked();
    fireEvent.click(box);
    await waitFor(() => expect(setTodoStatus).toHaveBeenCalledTimes(1));
    const sent = vi.mocked(setTodoStatus).mock.calls[0][0] as FormData;
    expect(sent.get("status")).toBe("todo");
  });

  it("việc Hoàn thành gạch ngang; số dashboard theo dữ liệu mới sau khi làm mới", () => {
    const { rerender } = renderWorkspace();
    expect(card("Việc số 3").querySelector("button")).toHaveClass("line-through");
    expect(within(statCard("Hoàn thành")).getByText("1")).toBeInTheDocument();
    expect(within(statCard("Đang thực hiện")).getByText("2")).toBeInTheDocument();

    // Server làm mới `/` sau khi việc 2 chuyển sang Hoàn thành (AC-04, FR-18).
    rerender(
      <TodoWorkspace
        initialTodos={[
          TODOS[0],
          { ...TODOS[1], status: "completed", is_done: true },
          TODOS[2],
          TODOS[3],
        ]}
        userEmail="nguoidung@example.com"
      />,
    );
    expect(within(statCard("Hoàn thành")).getByText("2")).toBeInTheDocument();
    expect(within(statCard("Đang thực hiện")).getByText("1")).toBeInTheDocument();
  });

  it("nút trong chi tiết gọi setTodoStatus", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Chi tiết: Việc số 1" }));
    const dialog = screen.getByRole("dialog", { name: "Chi tiết task" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Đánh dấu hoàn thành" }));
    await waitFor(() => expect(setTodoStatus).toHaveBeenCalledTimes(1));
    expect((vi.mocked(setTodoStatus).mock.calls[0][0] as FormData).get("status")).toBe("completed");
  });
});

describe("dashboard (D2, AC-12, AC-13)", () => {
  it("5 thẻ với số đúng, kèm tỉ lệ", () => {
    renderWorkspace();
    expect(within(statCard("Tổng số")).getByText("4")).toBeInTheDocument();
    expect(within(statCard("Hoàn thành")).getByText("1")).toBeInTheDocument();
    expect(within(statCard("Đang thực hiện")).getByText("2")).toBeInTheDocument();
    expect(within(statCard("Cần làm")).getByText("1")).toBeInTheDocument();
    // Việc 1 quá hạn; việc 3 hạn đã qua nhưng hoàn thành nên không tính.
    expect(within(statCard("Quá hạn")).getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Hoàn thành 25%")).toBeInTheDocument();
  });

  it("danh sách rỗng: toàn 0 và 0%", () => {
    renderWorkspace([]);
    for (const name of ["Tổng số", "Hoàn thành", "Đang thực hiện", "Cần làm", "Quá hạn"]) {
      expect(within(statCard(name)).getByText("0")).toBeInTheDocument();
    }
    expect(screen.getByText("Hoàn thành 0%")).toBeInTheDocument();
  });

  it("không phụ thuộc bộ lọc (FR-16, AC-06)", () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText("Trạng thái"), {
      target: { value: "in_progress" },
    });
    expect(visibleTitles()).toEqual(["Việc số 2", "Việc số 4"]);
    expect(within(statCard("Tổng số")).getByText("4")).toBeInTheDocument();
    expect(within(statCard("Hoàn thành")).getByText("1")).toBeInTheDocument();
  });

  it("nhãn 'Quá hạn' trên thẻ đúng theo dữ liệu (AC-14)", () => {
    renderWorkspace();
    expect(within(card("Việc số 1")).getByText("Quá hạn")).toBeInTheDocument();
    expect(within(card("Việc số 3")).queryByText("Quá hạn")).not.toBeInTheDocument();
    expect(within(card("Việc số 4")).queryByText("Quá hạn")).not.toBeInTheDocument();
  });

  it("FR-19: khối Tiến độ ở sidebar dùng cùng số liệu", () => {
    renderWorkspace();
    expect(screen.getByText("Hoàn thành 1/4 ghi chú")).toBeInTheDocument();
  });
});

describe("sidebar", () => {
  it("chỉ còn Tất cả note và Hôm nay", () => {
    renderWorkspace();
    const sidebar = screen.getByLabelText("Thanh điều hướng bên trái");
    expect(within(sidebar).getByRole("button", { name: "Tất cả note" })).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: "Hôm nay" })).toBeInTheDocument();
    expect(within(sidebar).queryByRole("button", { name: "Đang làm" })).not.toBeInTheDocument();
    expect(within(sidebar).queryByRole("button", { name: "Đã xong" })).not.toBeInTheDocument();
  });
});

describe("lọc và sắp xếp (AC-06..AC-11)", () => {
  it("AC-06, AC-07: lọc trạng thái rồi thêm ưu tiên", () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText("Trạng thái"), { target: { value: "in_progress" } });
    expect(visibleTitles()).toEqual(["Việc số 2", "Việc số 4"]);
    fireEvent.change(screen.getByLabelText("Ưu tiên"), { target: { value: "high" } });
    expect(visibleTitles()).toEqual(["Việc số 2"]);
  });

  it("D1: lọc một mức ưu tiên loại việc không có ưu tiên", () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText("Ưu tiên"), { target: { value: "medium" } });
    expect(visibleTitles()).toEqual(["Việc số 4"]);
  });

  it("AC-08: tìm kiếm kết hợp lọc ưu tiên", () => {
    renderWorkspace([
      mk(1, { title: "Báo cáo A", priority: "high" }),
      mk(2, { title: "Báo cáo B", priority: "low" }),
      mk(3, { title: "Khác", priority: "high" }),
    ]);
    fireEvent.change(screen.getByLabelText("Tìm kiếm note"), { target: { value: "báo cáo" } });
    fireEvent.change(screen.getByLabelText("Ưu tiên"), { target: { value: "high" } });
    expect(screen.getByText("Báo cáo A")).toBeInTheDocument();
    expect(screen.queryByText("Báo cáo B")).not.toBeInTheDocument();
    expect(screen.queryByText("Khác")).not.toBeInTheDocument();
  });

  it("AC-10, D1: 'Ưu tiên cao nhất' xếp Cao, Trung bình, Thấp, rồi không ưu tiên", () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText("Sắp xếp"), { target: { value: "priority" } });
    expect(visibleTitles()).toEqual(["Việc số 2", "Việc số 4", "Việc số 3", "Việc số 1"]);
  });

  it("AC-11: 'Hạn gần nhất' xếp hạn tăng dần, không hạn ở cuối", () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText("Sắp xếp"), { target: { value: "due" } });
    expect(visibleTitles()).toEqual(["Việc số 3", "Việc số 1", "Việc số 2", "Việc số 4"]);
  });

  it("mặc định 'Mới tạo nhất'; 'Cũ nhất' đảo ngược", () => {
    renderWorkspace();
    expect((screen.getByLabelText("Sắp xếp") as HTMLSelectElement).value).toBe("newest");
    expect(visibleTitles()).toEqual(["Việc số 1", "Việc số 2", "Việc số 3", "Việc số 4"]);
    fireEvent.change(screen.getByLabelText("Sắp xếp"), { target: { value: "oldest" } });
    expect(visibleTitles()).toEqual(["Việc số 4", "Việc số 3", "Việc số 2", "Việc số 1"]);
  });

  it("có 5 lựa chọn sắp xếp đúng câu chữ", () => {
    renderWorkspace();
    const select = screen.getByLabelText("Sắp xếp") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      "Mới tạo nhất",
      "Cũ nhất",
      "Hạn gần nhất",
      "Ngày bắt đầu sớm nhất",
      "Ưu tiên cao nhất",
    ]);
  });
});

// TC-13 (AC-09, FR-11)
describe("lọc ra rỗng (TC-13)", () => {
  function filterToEmpty() {
    fireEvent.change(screen.getByLabelText("Sắp xếp"), { target: { value: "oldest" } });
    fireEvent.change(screen.getByLabelText("Trạng thái"), { target: { value: "completed" } });
    fireEvent.change(screen.getByLabelText("Ưu tiên"), { target: { value: "high" } });
  }

  it("hiện thông báo và đúng một nút Xoá bộ lọc; bấm thì hiện lại đủ, sắp xếp giữ nguyên", () => {
    renderWorkspace();
    filterToEmpty();
    expect(screen.getByText("Không có công việc phù hợp.")).toBeInTheDocument();
    const buttons = screen.getAllByRole("button", { name: "Xoá bộ lọc" });
    expect(buttons).toHaveLength(1);

    fireEvent.click(buttons[0]);
    expect(screen.queryByText("Không có công việc phù hợp.")).not.toBeInTheDocument();
    expect((screen.getByLabelText("Trạng thái") as HTMLSelectElement).value).toBe("all");
    expect((screen.getByLabelText("Ưu tiên") as HTMLSelectElement).value).toBe("all");
    expect((screen.getByLabelText("Sắp xếp") as HTMLSelectElement).value).toBe("oldest");
    expect(visibleTitles()).toEqual(["Việc số 4", "Việc số 3", "Việc số 2", "Việc số 1"]);
  });

  it("nút Xoá bộ lọc trên thanh công cụ chỉ hiện khi có bộ lọc", () => {
    renderWorkspace();
    expect(screen.queryByRole("button", { name: "Xoá bộ lọc" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Trạng thái"), { target: { value: "in_progress" } });
    expect(screen.getByRole("button", { name: "Xoá bộ lọc" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xoá bộ lọc" }));
    expect(visibleTitles()).toHaveLength(4);
  });

  it("không có việc nào: giữ thông báo 'Chưa có ghi chú nào'", () => {
    renderWorkspace([]);
    expect(screen.getByText("Chưa có ghi chú nào")).toBeInTheDocument();
  });
});

// TC-14 (FR-10, FR-15)
describe("đổi dạng xem giữ lọc và sắp xếp; Tab (TC-14)", () => {
  it("lọc và sắp xếp giữ khi chuyển Grid -> List -> Tab -> Lịch -> Grid", () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText("Trạng thái"), { target: { value: "in_progress" } });
    fireEvent.change(screen.getByLabelText("Sắp xếp"), { target: { value: "oldest" } });

    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(visibleTitles()).toEqual(["Việc số 4", "Việc số 2"]);

    fireEvent.click(screen.getByRole("button", { name: "Tab" }));
    expect((screen.getByLabelText("Trạng thái") as HTMLSelectElement).value).toBe("in_progress");
    expect((screen.getByLabelText("Sắp xếp") as HTMLSelectElement).value).toBe("oldest");

    fireEvent.click(screen.getByRole("button", { name: "Lịch" }));
    expect((screen.getByLabelText("Trạng thái") as HTMLSelectElement).value).toBe("in_progress");

    fireEvent.click(screen.getByRole("button", { name: "Grid" }));
    expect(visibleTitles()).toEqual(["Việc số 4", "Việc số 2"]);
  });

  // Việc 4 không có hạn nên ngày hiển thị là ngày tạo (hôm nay).
  it("Tab: 5 tab, đếm đúng theo trạng thái", () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Tab" }));
    const tablist = screen.getByRole("tablist", { name: "Phân loại ghi chú theo tab" });
    const names = within(tablist).getAllByRole("tab").map((t) => t.textContent);
    expect(names).toEqual(["Tất cả4", "Cần làm1", "Đang làm2", "Hoàn thành1", "Hôm nay1"]);

    fireEvent.click(within(tablist).getByRole("tab", { name: /Đang làm/ }));
    expect(visibleTitles()).toEqual(["Việc số 2", "Việc số 4"]);
  });

  it("FR-10: Tab áp dụng bộ lọc sidebar/tìm kiếm/ưu tiên (đếm trên kết quả đã lọc)", () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText("Ưu tiên"), { target: { value: "high" } });
    fireEvent.click(screen.getByRole("button", { name: "Tab" }));
    const tablist = screen.getByRole("tablist", { name: "Phân loại ghi chú theo tab" });
    const names = within(tablist).getAllByRole("tab").map((t) => t.textContent);
    expect(names).toEqual(["Tất cả1", "Cần làm0", "Đang làm1", "Hoàn thành0", "Hôm nay0"]);
    expect(visibleTitles()).toEqual(["Việc số 2"]);
  });
});
