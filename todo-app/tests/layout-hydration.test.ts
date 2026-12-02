import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Đọc nguồn dạng text: tiện ích trình duyệt chèn class/thuộc tính vào <html>
// nên thẻ này phải có suppressHydrationWarning để tránh cảnh báo hydration.
const source = readFileSync(path.join(process.cwd(), "app", "layout.tsx"), "utf8");

describe("RootLayout hydration", () => {
  it("thẻ <html> có prop suppressHydrationWarning", () => {
    const tag = source.match(/<html\b[^>]*>/)?.[0] ?? "";
    expect(tag).toMatch(/\bsuppressHydrationWarning\b/);
  });
});
