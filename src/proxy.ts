import { NextResponse, type NextRequest } from "next/server";
/** First, cheap check: no session cookie means no private page. Pages and APIs verify the session itself against the database. */
export function proxy(req: NextRequest) {
  if (req.cookies.has("nk_session")) return NextResponse.next();
  const u = new URL("/login", req.url); u.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search); return NextResponse.redirect(u);
}
export const config = { matcher: ["/dashboard/:path*", "/profiles/:path*", "/generate/:path*", "/vedic/:path*", "/kp/:path*", "/western/:path*", "/compare/:path*", "/divisional/:path*", "/dasha/:path*", "/transits/:path*", "/matching/:path*", "/numerology/:path*", "/reports/:path*", "/saved/:path*", "/settings/:path*"] };
