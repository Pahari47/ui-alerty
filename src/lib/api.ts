import { apiBaseUrl } from "@/lib/env";

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(
    status: number,
    message: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

type ApiInit = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  json?: unknown;
  cookie?: string;
  signal?: AbortSignal;
  /** Public catalog reads omit `no-store` so a `use cache` loader can keep the response. */
  cache?: "public";
};

const LOCATION_SKIP = new Set(["body", "query", "path", "header", "cookie"]);

function fieldName(loc: unknown): string | undefined {
  if (!Array.isArray(loc)) return undefined;
  for (let index = loc.length - 1; index >= 0; index -= 1) {
    const part = loc[index];
    if (typeof part === "string" && !LOCATION_SKIP.has(part)) return part;
  }
  return undefined;
}

function fallbackMessage(status: number): string {
  if (status === 0) {
    return "Could not reach Alerty. Check your connection and try again.";
  }
  if (status === 401) return "Sign-in failed. Try again.";
  return "Something went wrong. Try again.";
}

function errorFromBody(status: number, body: unknown): ApiError {
  if (!body || typeof body !== "object" || !("detail" in body)) {
    return new ApiError(status, fallbackMessage(status));
  }

  const detail = (body as { detail: unknown }).detail;
  if (typeof detail === "string" && detail.trim().length > 0) {
    return new ApiError(status, detail);
  }

  if (!Array.isArray(detail)) {
    return new ApiError(status, fallbackMessage(status));
  }

  const fieldErrors: Record<string, string> = {};
  const messages: string[] = [];
  for (const item of detail) {
    if (!item || typeof item !== "object") continue;
    const record = item as { loc?: unknown; msg?: unknown };
    const message =
      typeof record.msg === "string" && record.msg.trim().length > 0
        ? record.msg
        : "Invalid value";
    messages.push(message);
    const field = fieldName(record.loc);
    if (field && !fieldErrors[field]) fieldErrors[field] = message;
  }

  return new ApiError(
    status,
    messages[0] ?? "Check the form and try again.",
    fieldErrors,
  );
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const headers = new Headers();
  headers.set("Accept", "application/json");
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (init.cookie && typeof window === "undefined") {
    headers.set("Cookie", init.cookie);
  }

  const publicCache = init.cache === "public";
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
      credentials: publicCache ? "omit" : "include",
      ...(publicCache ? {} : { cache: "no-store" as const }),
      signal: init.signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(0, fallbackMessage(0));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const body = text ? parseJson(text) : null;
  if (!response.ok) {
    throw errorFromBody(response.status, body);
  }

  return body as T;
}
