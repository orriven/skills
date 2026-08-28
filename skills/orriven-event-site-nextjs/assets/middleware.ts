// Keeps promotion attribution (`?pl=`) and a redemption code (`?code=`) across navigation, so a
// buyer who lands on /agenda from a promotion link and buys later on /tickets is still attributed.
// Attribution is best-effort and never blocks anything.
import { NextResponse, type NextRequest } from "next/server";

const COOKIE = { path: "/", sameSite: "lax" as const, maxAge: 60 * 60 * 24 * 7 };

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const pl = request.nextUrl.searchParams.get("pl");
  const code = request.nextUrl.searchParams.get("code");
  if (pl) response.cookies.set("orriven_pl", pl.slice(0, 64), COOKIE);
  if (code) response.cookies.set("orriven_code", code.toUpperCase().slice(0, 64), COOKIE);
  return response;
}

export const config = {
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
