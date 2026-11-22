import { cacheLife } from "next/cache";
import { listPlans } from "@/features/pricing/api";
import type { CatalogPlan } from "@/features/pricing/types";

export async function loadPublicPlans(): Promise<CatalogPlan[]> {
  "use cache";
  cacheLife("hours");
  return listPlans(undefined, { cache: "public" });
}
