import { NextResponse, type NextRequest } from "next/server";

/** Fast redirect for private areas. The pages and APIs still verify the session properly. */
export function middleware(request: NextRequest) {
  const token = request.cookies.get("bv_session")?.value;
  if (!token) {
    const url = request.nextUrl.clone();
    const next = url.pathname + url.search;
    url.pathname = "/login";
    url.search = "";
    if (next !== "/dashboard") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
  runtime: "nodejs",
};
