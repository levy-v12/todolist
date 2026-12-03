import { describe, expect, it } from "vitest";
import {
  applyTodoView,
  filterByStatusAndPriority,
  filterByTab,
  getDashboardStats,
  getTabCounts,
  getTodoStatus,
  isOverdue,
  sortTodos,
  type TodoRecord,
  type TodoViewOptions,
} from "@/lib/todo-views";

const NOW = new Date(2026, 11, 2, 12, 0);
const TODAY = "2026-12-02";
const at = (day: number, hour = 9) =>
  new Date(2026, 11, day, hour, 0).toISOString();

let counter = 0;
function todo(overrides: Partial<TodoRecord> = {}): TodoRecord {
  counter += 1;
  return {
    id: `id-${counter}`,
    title: `Việc ${counter}`,
    is_done: false,
    created_at: at(1),
    ...overrides,
  };
}

const ids = (list: TodoRecord[]) => list.map((t) => t.id);
const DEFAULT_VIEW: TodoViewOptions = {
  sidebar: "all",
  search: "",
  status: "all",
  priority: "all",
  sort: "newest",
};

describe("getTodoStatus", () => {
  it("dùng status nếu có, nếu không suy ra từ is_done", () => {
    expect(getTodoStatus(todo({ status: "in_progress" }))).toBe("in_progress");
    expect(getTodoStatus(todo({ is_done: true }))).toBe("completed");
    expect(getTodoStatus(todo({ is_done: false }))).toBe("todo");
  });
});

// TC-07: lọc
describe("lọc theo trạng thái và ưu tiên (FR-07..09)", () => {
  const list = [
    todo({ id: "a", status: "todo", priority: "high", title: "Báo cáo quý" }),
    todo({ id: "b", status: "in_progress", priority: "high", title: "Báo cáo tuần" }),
    todo({ id: "c", status: "in_progress", priority: "low", title: "Dọn nhà" }),
    todo({ id: "d", status: "completed", priority: "medium", title: "Báo cáo cũ" }),
    todo({ id: "e", status: "todo", priority: null, title: "Chưa có ưu tiên" }),
  ];

  it.each([
    ["todo", ["a", "e"]],
    ["in_progress", ["b", "c"]],
    ["completed", ["d"]],
  ] as const)("trạng thái %s", (status, expected) => {
    expect(ids(filterByStatusAndPriority(list, status, "all"))).toEqual(expected);
  });

  it.each([
    ["high", ["a", "b"]],
    ["medium", ["d"]],
    ["low", ["c"]],
  ] as const)("ưu tiên %s", (priority, expected) => {
    expect(ids(filterByStatusAndPriority(list, "all", priority))).toEqual(expected);
  });

  it("D1: lọc một mức ưu tiên cụ thể loại việc không có ưu tiên", () => {
    for (const p of ["low", "medium", "high"] as const) {
      expect(ids(filterByStatusAndPriority(list, "all", p))).not.toContain("e");
    }
  });

  it('"Tất cả" không lọc, kể cả việc không có ưu tiên', () => {
    expect(filterByStatusAndPriority(list, "all", "all")).toHaveLength(5);
  });

  it("kết hợp trạng thái + ưu tiên bằng VÀ", () => {
    expect(ids(filterByStatusAndPriority(list, "in_progress", "high"))).toEqual(["b"]);
  });

  it("kết hợp với tìm kiếm", () => {
    const result = applyTodoView(list, {
      ...DEFAULT_VIEW,
      search: "báo cáo",
      priority: "high",
    });
    expect(ids(result).sort()).toEqual(["a", "b"]);
  });

  it('kết hợp với sidebar "Hôm nay"', () => {
    const withDates = [
      todo({ id: "x", status: "todo", due_at: at(2) }),
      todo({ id: "y", status: "todo", due_at: at(3) }),
      todo({ id: "z", status: "completed", due_at: at(2) }),
    ];
    const result = applyTodoView(
      withDates,
      { ...DEFAULT_VIEW, sidebar: "today", status: "todo" },
      TODAY,
    );
    expect(ids(result)).toEqual(["x"]);
  });
});

// TC-08: sắp xếp
describe("sortTodos (FR-12, FR-13, BR-09, D1)", () => {
  it("không đổi mảng gốc", () => {
    const list = [todo({ created_at: at(1) }), todo({ created_at: at(2) })];
    const snapshot = ids(list);
    sortTodos(list, "newest");
    expect(ids(list)).toEqual(snapshot);
  });

  it('"newest": created_at giảm dần; "oldest": tăng dần', () => {
    const list = [
      todo({ id: "a", created_at: at(2) }),
      todo({ id: "b", created_at: at(3) }),
      todo({ id: "c", created_at: at(1) }),
    ];
    expect(ids(sortTodos(list, "newest"))).toEqual(["b", "a", "c"]);
    expect(ids(sortTodos(list, "oldest"))).toEqual(["c", "a", "b"]);
  });

  it('"due": hạn tăng dần, không hạn xếp cuối, bằng nhau theo created_at giảm', () => {
    const list = [
      todo({ id: "none", due_at: null, created_at: at(5) }),
      todo({ id: "late", due_at: at(20), created_at: at(1) }),
      todo({ id: "soon-old", due_at: at(10), created_at: at(1) }),
      todo({ id: "soon-new", due_at: at(10), created_at: at(4) }),
    ];
    expect(ids(sortTodos(list, "due"))).toEqual([
      "soon-new",
      "soon-old",
      "late",
      "none",
    ]);
  });

  it('"start": ngày bắt đầu tăng dần, không có xếp cuối', () => {
    const list = [
      todo({ id: "none", created_at: at(5) }),
      todo({ id: "b", start_at: at(9), created_at: at(1) }),
      todo({ id: "a", start_at: at(3), created_at: at(1) }),
    ];
    expect(ids(sortTodos(list, "start"))).toEqual(["a", "b", "none"]);
  });

  it('"priority": Cao > Trung bình > Thấp > không có ưu tiên (D1)', () => {
    const list = [
      todo({ id: "none", priority: null }),
      todo({ id: "low", priority: "low" }),
      todo({ id: "high", priority: "high" }),
      todo({ id: "medium", priority: "medium" }),
    ];
    expect(ids(sortTodos(list, "priority"))).toEqual([
      "high",
      "medium",
      "low",
      "none",
    ]);
  });

  it('"priority": bằng nhau thì hạn tăng dần (rỗng cuối) rồi created_at giảm', () => {
    const list = [
      todo({ id: "no-due", priority: "high", due_at: null, created_at: at(9) }),
      todo({ id: "due-late", priority: "high", due_at: at(20), created_at: at(1) }),
      todo({ id: "due-soon", priority: "high", due_at: at(10), created_at: at(1) }),
      todo({ id: "no-due-older", priority: "high", due_at: null, created_at: at(2) }),
    ];
    expect(ids(sortTodos(list, "priority"))).toEqual([
      "due-soon",
      "due-late",
      "no-due",
      "no-due-older",
    ]);
  });
});

// TC-09 + D2: dashboard
describe("getDashboardStats (FR-16, FR-17, D2)", () => {
  it("danh sách rỗng: toàn 0, 0%", () => {
    expect(getDashboardStats([], NOW)).toEqual({
      total: 0,
      completed: 0,
      inProgress: 0,
      todo: 0,
      overdue: 0,
      percent: 0,
    });
  });

  it("chỉ một trạng thái", () => {
    const list = [todo({ status: "todo" }), todo({ status: "todo" })];
    expect(getDashboardStats(list, NOW)).toMatchObject({
      total: 2,
      todo: 2,
      completed: 0,
      inProgress: 0,
      percent: 0,
    });
  });

  it("AC-12: 10 việc = 5 hoàn thành, 3 đang làm, 2 cần làm", () => {
    const list = [
      ...Array.from({ length: 5 }, () => todo({ status: "completed" })),
      ...Array.from({ length: 3 }, () => todo({ status: "in_progress" })),
      ...Array.from({ length: 2 }, () => todo({ status: "todo" })),
    ];
    expect(getDashboardStats(list, NOW)).toMatchObject({
      total: 10,
      completed: 5,
      inProgress: 3,
      todo: 2,
      percent: 50,
    });
  });

  it("Tổng số = Cần làm + Đang thực hiện + Hoàn thành", () => {
    const stats = getDashboardStats(
      [todo({ is_done: true }), todo({ status: "in_progress" }), todo()],
      NOW,
    );
    expect(stats.total).toBe(stats.todo + stats.inProgress + stats.completed);
  });

  it("tỉ lệ làm tròn xuống: 1/3 = 33%, 2/3 = 66%", () => {
    const one = [
      todo({ status: "completed" }),
      todo({ status: "todo" }),
      todo({ status: "todo" }),
    ];
    const two = [
      todo({ status: "completed" }),
      todo({ status: "completed" }),
      todo({ status: "todo" }),
    ];
    expect(getDashboardStats(one, NOW).percent).toBe(33);
    expect(getDashboardStats(two, NOW).percent).toBe(66);
  });

  it("D2: đếm Quá hạn đúng theo dữ liệu", () => {
    const list = [
      todo({ status: "todo", due_at: at(1) }), // quá hạn
      todo({ status: "in_progress", due_at: at(1) }), // quá hạn
      todo({ status: "completed", due_at: at(1) }), // đã hoàn thành
      todo({ status: "todo", due_at: at(20) }), // chưa tới hạn
      todo({ status: "todo", due_at: null }), // không hạn
    ];
    expect(getDashboardStats(list, NOW).overdue).toBe(2);
  });
});

// TC-10: quá hạn
describe("isOverdue (BR-10, D2)", () => {
  it("hạn đã qua, chưa hoàn thành: quá hạn", () => {
    expect(isOverdue(todo({ due_at: at(1) }), NOW)).toBe(true);
    expect(isOverdue(todo({ status: "in_progress", due_at: at(1) }), NOW)).toBe(true);
  });

  it("hạn chưa qua: không quá hạn", () => {
    expect(isOverdue(todo({ due_at: at(20) }), NOW)).toBe(false);
  });

  it("không có hạn: không bao giờ quá hạn", () => {
    expect(isOverdue(todo({ due_at: null }), NOW)).toBe(false);
    expect(isOverdue(todo(), NOW)).toBe(false);
  });

  it("đã hoàn thành: không quá hạn (theo status hoặc is_done)", () => {
    expect(isOverdue(todo({ status: "completed", due_at: at(1) }), NOW)).toBe(false);
    expect(isOverdue(todo({ is_done: true, due_at: at(1) }), NOW)).toBe(false);
  });

  it("hạn không parse được: không quá hạn", () => {
    expect(isOverdue(todo({ due_at: "xxx" }), NOW)).toBe(false);
  });
});

describe("tab (FR-10)", () => {
  const list = [
    todo({ id: "a", status: "todo", due_at: at(2) }),
    todo({ id: "b", status: "in_progress" }),
    todo({ id: "c", status: "completed" }),
  ];

  it("lọc theo tab trạng thái và Hôm nay", () => {
    expect(ids(filterByTab(list, "all", TODAY))).toEqual(["a", "b", "c"]);
    expect(ids(filterByTab(list, "todo", TODAY))).toEqual(["a"]);
    expect(ids(filterByTab(list, "in_progress", TODAY))).toEqual(["b"]);
    expect(ids(filterByTab(list, "completed", TODAY))).toEqual(["c"]);
    expect(ids(filterByTab(list, "today", TODAY))).toEqual(["a"]);
  });

  it("đếm đúng theo trạng thái", () => {
    expect(getTabCounts(list, TODAY)).toEqual({
      all: 3,
      todo: 1,
      in_progress: 1,
      completed: 1,
      today: 1,
    });
  });
});
