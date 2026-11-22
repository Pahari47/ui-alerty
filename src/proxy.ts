import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decideHost } from "@/lib/hosts";

export function proxy(request: NextRequest) {
  const { hostname, pathname, search } = request.nextUrl;
  const decision = decideHost(hostname, pathname, search);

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
