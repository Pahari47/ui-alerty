import type { Metadata } from "next";
import { CronMonitoring } from "@/features/marketing/cron-monitoring";
import { JsonLd } from "@/lib/json-ld";
import { absoluteMarketingUrl, withMarketingCanonical } from "@/lib/seo";

const TITLE = "Cron monitoring that alerts when a job misses its ping";
const DESCRIPTION =
  "Add one line to a crontab. The job pings Alerty when it finishes, and a late ping sends an alert.";

export const metadata: Metadata = withMarketingCanonical("/cron-monitoring", {
  title: TITLE,
  description: DESCRIPTION,
});

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: absoluteMarketingUrl("/"),
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Cron monitoring",
      item: absoluteMarketingUrl("/cron-monitoring"),
    },
  ],
};

export default function CronMonitoringPage() {
  return (
    <>
      <JsonLd data={breadcrumb} />
      <CronMonitoring />
    </>
  );
}
