import { ApiError, api } from "@/lib/api";

export type BadgeJson = {
  label: string;
  status: string;
};

export type BadgeShields = {
  schemaVersion: number;
  label: string;
  message: string;
  color: string;
};

export type BadgePayloadFormat = "json" | "shields";

export async function loadBadgeResponse(
  token: string,
  format: BadgePayloadFormat,
  signal: AbortSignal,
): Promise<BadgeJson | BadgeShields> {
  const body: unknown = await api<unknown>(
    `/badge/${encodeURIComponent(token)}?format=${format}`,
    { signal },
  );
  if (format === "json") {
    if (!isBadgeJson(body)) {
      throw new ApiError(0, "Badge response was not the expected shape.");
    }
    return body;
  }
  if (!isBadgeShields(body)) {
    throw new ApiError(0, "Badge response was not the expected shape.");
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBadgeJson(value: unknown): value is BadgeJson {
  return isRecord(value) && typeof value.label === "string" && typeof value.status === "string";
}

function isBadgeShields(value: unknown): value is BadgeShields {
  return (
    isRecord(value) &&
    typeof value.schemaVersion === "number" &&
    Number.isFinite(value.schemaVersion) &&
    typeof value.label === "string" &&
    typeof value.message === "string" &&
    typeof value.color === "string"
  );
}
