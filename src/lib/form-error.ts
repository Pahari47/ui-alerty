import { ApiError } from "@/lib/api";

export function applyApiError(
  error: unknown,
  known: readonly string[],
  aliases: Record<string, string> = {},
): { form: string | null; fields: Record<string, string> } {
  if (!(error instanceof ApiError)) {
    return { form: "Something went wrong. Try again.", fields: {} };
  }

  const allowed = new Set(known);
  const fields: Record<string, string> = {};
  const leftover: string[] = [];
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const name = aliases[key] ?? key;
    if (allowed.has(name)) {
      if (!fields[name]) fields[name] = message;
    } else {
      leftover.push(message);
    }
  }

  if (Object.keys(fields).length === 0 && leftover.length === 0) {
    return { form: error.message, fields };
  }

  return {
    form: leftover.length > 0 ? leftover.join(" ") : null,
    fields,
  };
}
