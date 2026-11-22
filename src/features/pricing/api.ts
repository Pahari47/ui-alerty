import { api } from "@/lib/api";
import { parsePlans, type CatalogPlan } from "@/features/pricing/types";

export async function listPlans(
  signal?: AbortSignal,
  options?: { cache?: "public" },
): Promise<CatalogPlan[]> {
  return parsePlans(await api("/v1/plans", { signal, cache: options?.cache }));
}
