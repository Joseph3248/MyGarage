import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Barrera ligera: sin cookie de sesión → /login. La verificación real
// ocurre en el servidor con requireUser() / requireAdmin().
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic = pathname === "/login" || pathname === "/register";
  const hasSession =
    req.cookies.has("authjs.session-token") || req.cookies.has("__Secure-authjs.session-token");
  if (!isPublic && !hasSession) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|share|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|pwa-icon).*)"],
};
