// 마지막으로 연 매장을 쿠키에 기억하고, 첫 화면으로 오면 그 매장으로 보낸다

import { NextResponse, type NextRequest } from "next/server";
import { LAST_STORE_COOKIE, isValidStoreId } from "@/lib/store";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const lastStoreId = request.cookies.get(LAST_STORE_COOKIE)?.value;
    if (request.method === "GET" && lastStoreId && isValidStoreId(lastStoreId)) {
      return NextResponse.redirect(new URL(`/s/${lastStoreId}`, request.url));
    }
    return NextResponse.next();
  }

  const storeId = pathname.split("/")[2] ?? "";
  const response = NextResponse.next();
  if (isValidStoreId(storeId)) {
    response.cookies.set({
      name: LAST_STORE_COOKIE,
      value: storeId,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR_IN_SECONDS,
    });
  }
  return response;
}

export const config = {
  matcher: ["/", "/s/:storeId"],
};
