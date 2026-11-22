import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { APP_HOST, MARKETING_ORIGIN } from "@/lib/seo";

function hostnameFromHostHeader(host: string | null): string {
  if (!host) return "";
  return host.split(",")[0].trim().replace(/:\d+$/, "").toLowerCase();
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = hostnameFromHostHeader((await headers()).get("host"));

  if (host === APP_HOST) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${MARKETING_ORIGIN}/sitemap.xml`,
  };
}
