// Các trang cho phép vào khi chưa đăng nhập (người đã đăng nhập thì về "/").
export const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

// Route xác nhận liên kết email: cho đi tiếp dù đã hay chưa đăng nhập.
export const CONFIRM_ROUTE = "/auth/confirm";

// Trả về đường dẫn cần chuyển tới, hoặc null nếu cho đi tiếp.
export function authRedirectTarget(
  pathname: string,
  isSignedIn: boolean,
): string | null {
  if (pathname === CONFIRM_ROUTE) return null;
  const isAuthPage = AUTH_PAGES.includes(pathname);
  if (!isSignedIn && !isAuthPage) return "/login";
  if (isSignedIn && isAuthPage) return "/";
  return null;
}
