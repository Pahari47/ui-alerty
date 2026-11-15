import {
  isRecord,
  missing,
  requireNullableString,
  requireString,
} from "@/lib/parse";

export type ApiKey = {
  id: string;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

export type CreatedApiKey = ApiKey & {
  key: string;
};

export function parseApiKey(value: unknown): ApiKey {
  if (!isRecord(value)) missing("api key");
  return {
    id: requireString(value, "id"),
    name: requireString(value, "name"),
    prefix: requireString(value, "prefix"),
    created_at: requireString(value, "created_at"),
    last_used_at: requireNullableString(value, "last_used_at"),
    revoked_at: requireNullableString(value, "revoked_at"),
  };
}

export function parseApiKeys(value: unknown): ApiKey[] {
  if (!Array.isArray(value)) missing("api keys");
  return value.map((item) => parseApiKey(item));
}

export function parseCreatedApiKey(value: unknown): CreatedApiKey {
  const apiKey = parseApiKey(value);
  if (!isRecord(value)) missing("key");
  const key = requireString(value, "key");
  if (key.length === 0) missing("key");
  return {
    id: apiKey.id,
    name: apiKey.name,
    prefix: apiKey.prefix,
    created_at: apiKey.created_at,
    last_used_at: apiKey.last_used_at,
    revoked_at: apiKey.revoked_at,
    key,
  };
}

export function withoutSecret(created: CreatedApiKey): ApiKey {
  return {
    id: created.id,
    name: created.name,
    prefix: created.prefix,
    created_at: created.created_at,
    last_used_at: created.last_used_at,
    revoked_at: created.revoked_at,
  };
}
