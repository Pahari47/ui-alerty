import { ApiError } from "@/lib/api";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function missing(field: string): never {
  throw new ApiError(0, `Alertify response is missing ${field}.`);
}

export function requireString(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  if (typeof value !== "string") missing(field);
  return value;
}

export function requireNullableString(
  record: Record<string, unknown>,
  field: string,
): string | null {
  if (!(field in record)) missing(field);
  const value = record[field];
  if (value === null) return null;
  if (typeof value !== "string") missing(field);
  return value;
}

export function requireBoolean(record: Record<string, unknown>, field: string): boolean {
  const value = record[field];
  if (typeof value !== "boolean") missing(field);
  return value;
}

export function requireInteger(record: Record<string, unknown>, field: string): number {
  const value = record[field];
  if (typeof value !== "number" || !Number.isInteger(value)) missing(field);
  return value;
}

export function requireNullableInteger(
  record: Record<string, unknown>,
  field: string,
): number | null {
  if (!(field in record)) missing(field);
  const value = record[field];
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value)) missing(field);
  return value;
}

export function requireStringList(record: Record<string, unknown>, field: string): string[] {
  const value = record[field];
  if (!Array.isArray(value)) missing(field);
  const items: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") missing(field);
    items.push(item);
  }
  return items;
}
