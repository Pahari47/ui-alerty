import { api } from "@/lib/api";
import { missing } from "@/lib/parse";
import {
  parseApiKey,
  parseApiKeys,
  parseCreatedApiKey,
  type ApiKey,
  type CreatedApiKey,
} from "@/features/api-keys/types";

export async function listApiKeys(signal?: AbortSignal): Promise<ApiKey[]> {
  return parseApiKeys(await api("/v1/api-keys", { signal }));
}

export async function createApiKey(name: string): Promise<CreatedApiKey> {
  return parseCreatedApiKey(
    await api("/v1/api-keys", { method: "POST", json: { name } }),
  );
}

export async function revokeApiKey(id: string): Promise<ApiKey> {
  const apiKey = parseApiKey(
    await api(`/v1/api-keys/${encodeURIComponent(id)}/revoke`, { method: "POST" }),
  );
  if (apiKey.revoked_at === null) missing("revoked_at");
  return apiKey;
}
