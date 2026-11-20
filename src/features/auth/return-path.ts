const DEFAULT_RETURN_PATH = "/monitors";

const BLOCKED_PATHS = new Set(["/login", "/signup", "/login/", "/signup/"]);

function parsedNext(value: string): URL | null {
  if (value.length === 0 || value.length > 2048) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (value.includes("\\") || value.includes("://")) return null;
  if (/[\u0000-\u001F\u007F\s]/.test(value)) return null;

  let url: URL;
  try {
    url = new URL(value, "http://localhost");
  } catch {
    return null;
  }
  if (url.origin !== "http://localhost") return null;
  if (url.username !== "" || url.password !== "") return null;
  if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) return null;
  if (url.pathname.includes("\\")) return null;
  if (BLOCKED_PATHS.has(url.pathname)) return null;
  return url;
}

export function safeNextPath(value: string | null | undefined): string {
  if (typeof value !== "string" || parsedNext(value) === null) return DEFAULT_RETURN_PATH;
  return value;
}

export function authHref(path: "/login" | "/signup", next: string | null | undefined): string {
  if (typeof next !== "string" || parsedNext(next) === null) return path;
  return `${path}?next=${encodeURIComponent(safeNextPath(next))}`;
}

export function returnPathFromLocation(pathname: string, search: string): string {
  const query = search.startsWith("?") ? search.slice(1) : search;
  if (query === "") return pathname;
  return `${pathname}?${query}`;
}

export function loginHrefFromLocation(): string {
  if (typeof window === "undefined") return "/login";
  return authHref(
    "/login",
    returnPathFromLocation(window.location.pathname, window.location.search),
  );
}

export function nextFromLocation(): string {
  if (typeof window === "undefined") return DEFAULT_RETURN_PATH;
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}
