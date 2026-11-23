const APEX_HOST = "alerty.in";
const WWW_HOST = "www.alerty.in";
const APP_HOST = "app.alerty.in";

const APEX_ORIGIN = "https://alerty.in";
const APP_ORIGIN = "https://app.alerty.in";

const APP_PATHS = [
  "/login",
  "/signup",
  "/forgot",
  "/reset",
  "/verify",
  "/monitors",
  "/projects",
  "/channels",
  "/settings",
  "/badges",
] as const;

const MARKETING_PATHS = [
  "/pricing",
  "/cron-monitoring",
  "/docs",
  "/privacy",
  "/terms",
  "/blog",
  "/tools",
] as const;

const APEX_SERVED_PATHS = ["/v1", "/badge", "/health"] as const;

export type HostDecision =
  | { action: "redirect"; url: string }
  | { action: "continue"; noindex: boolean };

function isExactOrPrefix(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

function matchesAny(pathname: string, bases: readonly string[]): boolean {
  return bases.some((base) => isExactOrPrefix(pathname, base));
}

function isNextInternal(pathname: string): boolean {
  return isExactOrPrefix(pathname, "/_next");
}

function hasFileExtension(pathname: string): boolean {
  const segment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return segment.includes(".");
}

function isMarketingPath(pathname: string): boolean {
  return pathname === "/" || matchesAny(pathname, MARKETING_PATHS);
}

function redirectTo(origin: string, pathname: string, search: string): HostDecision {
  return { action: "redirect", url: new URL(pathname + search, origin).toString() };
}

function continueRequest(noindex: boolean): HostDecision {
  return { action: "continue", noindex };
}

export function decideHost(hostname: string, pathname: string, search: string): HostDecision {
  const host = hostname.toLowerCase();

  if (host !== WWW_HOST && host !== APEX_HOST && host !== APP_HOST) {
    return continueRequest(false);
  }

  if (isNextInternal(pathname) || hasFileExtension(pathname)) {
    return continueRequest(host === APP_HOST);
  }

  if (matchesAny(pathname, APEX_SERVED_PATHS)) {
    if (host === APP_HOST) {
      return redirectTo(APEX_ORIGIN, pathname, search);
    }
    return continueRequest(false);
  }

  if (host === WWW_HOST) {
    return redirectTo(APEX_ORIGIN, pathname, search);
  }

  if (host === APEX_HOST) {
    if (matchesAny(pathname, APP_PATHS)) {
      return redirectTo(APP_ORIGIN, pathname, search);
    }
    return continueRequest(false);
  }

  if (isMarketingPath(pathname)) {
    return redirectTo(APEX_ORIGIN, pathname, search);
  }

  return continueRequest(true);
}
