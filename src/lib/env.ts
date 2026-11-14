const DEFAULT_API_URL = "http://localhost:8000";

export function apiBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!value) return DEFAULT_API_URL;
  return value.replace(/\/+$/, "");
}

export function googleClientId(): string | undefined {
  const value = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  return value ? value : undefined;
}
