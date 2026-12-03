import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// TC-15: kiểm nội dung migration phiên bản 1 (không có Postgres thật; xem SRS 15.1).
const DIR = path.join(process.cwd(), "supabase", "migrations");
const files = readdirSync(DIR).sort();
const FILE = "20260108000000_todos_status_priority_category_start.sql";

// Bỏ comment và gom khoảng trắng để so khớp ổn định.
const sql = readFileSync(path.join(DIR, FILE), "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join(" ")
  .replace(/\s+/g, " ")
  .toLowerCase();

describe("migration phiên bản 1", () => {
  it("nằm sau migration cuối cũ và không sửa migration cũ", () => {
    expect(files.at(-1)).toBe(FILE);
    expect(files).toHaveLength(8);
  });

  it("thêm bốn cột; status not null mặc định todo", () => {
    expect(sql).toContain("add column if not exists status text not null default 'todo'");
    expect(sql).toContain("add column if not exists priority text,");
    expect(sql).toContain("add column if not exists category text,");
    expect(sql).toContain("add column if not exists start_at timestamptz");
  });

  it("D1: priority và category cho phép null, không có mặc định", () => {
    expect(sql).not.toMatch(/priority text[^,;]*(default|not null)/);
    expect(sql).not.toMatch(/category text[^,;]*(default|not null)/);
    expect(sql).toContain("check (priority is null or priority in ('low', 'medium', 'high'))");
    expect(sql).toContain("check (category is null or category in ('work', 'personal', 'study'))");
  });

  it("có check cho status và start_at <= due_at", () => {
    expect(sql).toContain("check (status in ('todo', 'in_progress', 'completed'))");
    expect(sql).toContain(
      "check (start_at is null or due_at is null or start_at <= due_at)",
    );
  });

  it("BR-06: chuyển is_done = true thành completed; không đặt priority/category cho dữ liệu cũ", () => {
    expect(sql).toMatch(
      /update public\.todos set status = 'completed' where is_done = true/,
    );
    expect(sql).not.toMatch(/set[^;]*priority\s*=/);
    expect(sql).not.toMatch(/set[^;]*category\s*=/);
  });

  it("BR-11: chỉ mở grant update theo cột cho bốn cột mới", () => {
    expect(sql).toContain(
      "grant update (status, priority, category, start_at) on public.todos to authenticated",
    );
    expect(sql).not.toMatch(/grant (all|update) on public\.todos/);
    expect(sql).not.toContain("anon");
    expect(sql).not.toContain("service_role");
  });

  it("RLS không đổi: không tạo/sửa/xoá policy, không tắt RLS", () => {
    expect(sql).not.toMatch(/(create|alter|drop) policy/);
    expect(sql).not.toContain("row level security");
  });

  it("chạy lại an toàn: constraint được drop if exists trước khi thêm", () => {
    for (const name of [
      "todos_status_check",
      "todos_priority_check",
      "todos_category_check",
      "todos_start_before_due_check",
    ]) {
      expect(sql).toContain(`drop constraint if exists ${name}`);
    }
  });
});
