import type { MetadataRoute } from "next";
import { allDocsPages, docsHref } from "@/features/docs/manifest";
import { absoluteMarketingUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/pricing",
    "/cron-monitoring",
    ...allDocsPages().map((page) => docsHref(page.slug)),
    "/privacy",
    "/terms",
  ];

  return paths.map((path) => ({ url: absoluteMarketingUrl(path) }));
}
