import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware() {
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // 允许访问设置页面和认证 API
        if (
          req.nextUrl.pathname.startsWith("/setup") ||
          req.nextUrl.pathname.startsWith("/api/auth")
        ) {
          return true;
        }
        // 其他页面需要登录
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: [
    /*
     * 匹配所有请求路径，除了以下开头的：
     * - _next/static (静态文件)
     * - _next/image (图片优化)
     * - favicon.ico (网站图标)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
