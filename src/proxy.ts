import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing, LOCALE_COOKIE } from "./i18n/routing";
import { refreshAdminSession } from "./lib/admin/session";

const intl = createMiddleware(routing);
const ONE_YEAR = 60 * 60 * 24 * 365;

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The admin is not localised by URL; it only needs its sign-in session kept fresh.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const res = await refreshAdminSession(request);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  // Bare "/" goes to the remembered language, otherwise English. No Accept-Language redirect.
  if (pathname === "/") {
    const remembered = request.cookies.get(LOCALE_COOKIE)?.value;
    if (remembered === "ar") return NextResponse.redirect(new URL("/ar", request.url));
  }

  const response = intl(request);

  // Remember the language of the last page the shopper chose to view.
  const segment = pathname.split("/")[1];
  if (segment === "en" || segment === "ar") {
    response.cookies.set(LOCALE_COOKIE, segment, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: "/((?!api|_next|_vercel|media|.*\\..*).*)",
};
