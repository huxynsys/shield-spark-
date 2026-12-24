import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, createNonce } from "@/lib/security-headers";

/**
 * Gives every page request its own nonce and CSP. Next.js reads the nonce from the request's CSP header
 * and adds it to its own scripts. Pages must render per request for this (see the root layout).
 */
export function proxy(request: NextRequest) {
  const csp = buildCsp(createNonce(), process.env.NODE_ENV === "development");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: API routes return JSON, and static files carry no scripts of their own.
      source: "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|logo-shieldspark.png|logo-shield-mark.png).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
