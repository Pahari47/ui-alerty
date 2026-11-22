import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decideHost } from "@/lib/hosts";

function requestHostname(request: NextRequest): string {
  const header = request.headers.get("host");
  const raw = header && header.trim().length > 0 ? header : request.nextUrl.hostname;
  return raw.split(",")[0].trim().replace(/:\d+$/, "").toLowerCase();
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const decision = decideHost(requestHostname(request), pathname, search);

  if (decision.action === "redirect") {
    return NextResponse.redirect(decision.url, 301);
  }

  const response = NextResponse.next();
  if (decision.noindex) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - public assets with a static extension (css, images, fonts)
     * Flight requests (.rsc) stay included so client navigations still redirect.
     */
    "/((?!_next/static|_next/image|.*\\.(?:avif|css|gif|ico|jpeg|jpg|js|map|png|svg|txt|webp|woff|woff2|xml)$).*)",
  ],
};
