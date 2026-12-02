import { type NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. NEVER redirect API routes - they must handle auth themselves (returning 401 JSON)
  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  // 2. Allow Next.js internals and static files
  if (pathname.startsWith("/_next") || pathname === "/favicon.ico" || pathname.includes(".")) {
    return NextResponse.next();
  }

  // 3. Always allow /login (LoginPage redirects already-authenticated users via getCurrentUser)
  if (pathname.startsWith("/login")) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(
    request.cookies.get("tracklist.session_token")?.value ||
      request.cookies.get("__Secure-tracklist.session_token")?.value,
  );

  // 4. Optimistic redirect for unauthenticated page requests
  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    const destination = pathname + request.nextUrl.search;
    if (destination && destination !== "/") {
      loginUrl.searchParams.set("next", destination);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
