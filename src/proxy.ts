import { NextResponse, type NextRequest } from "next/server";
import { isSuspiciousProbePath, sanitizeAdminNextPath } from "@/lib/security/http";

/**
 * Defense-in-depth edge proxy (Next.js 16 convention):
 * 1. Immediately drops automated vulnerability/reconnaissance probes (.env, .git, wp-admin, traversal)
 *    with opaque responses so scanners receive zero stack or framework information.
 * 2. Enforces non-indexable, non-cacheable headers on /admin and /api routes.
 * 3. Protects /admin routes (while every admin page, Server Action, and API Route Handler ALSO
 *    independently verifies the session and role server-side).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Drop scanner probes, secret-file snooping, and path traversal attempts silently
  if (isSuspiciousProbePath(pathname)) {
    return new NextResponse(null, {
      status: 404,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const hasBetterAuthCookie =
      request.cookies.has("better-auth.session_token") ||
      request.cookies.has("__Secure-better-auth.session_token");
    const hasLocalPreviewCookie = request.cookies.has("chichi_local_admin_session");

    if (!hasBetterAuthCookie && !hasLocalPreviewCookie) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", sanitizeAdminNextPath(pathname));
      const redirectRes = NextResponse.redirect(loginUrl);
      redirectRes.headers.set("Cache-Control", "no-store, private");
      redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return redirectRes;
    }
  }

  const response = NextResponse.next();

  if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
