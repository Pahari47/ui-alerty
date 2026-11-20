import type { MDXContent } from "mdx/types";
import { allDocsPages } from "@/features/docs/manifest";

const loaders: Record<string, () => Promise<{ default: MDXContent }>> = {
  "": () => import("@/content/docs/overview.mdx"),
  concepts: () => import("@/content/docs/concepts.mdx"),
  "configuring-monitors": () => import("@/content/docs/configuring-monitors.mdx"),
  slugs: () => import("@/content/docs/slugs.mdx"),
  "keyword-filtering": () => import("@/content/docs/keyword-filtering.mdx"),
  "only-post": () => import("@/content/docs/only-post.mdx"),
  "pinging-api": () => import("@/content/docs/pinging-api.mdx"),
  shell: () => import("@/content/docs/shell.mdx"),
  "shell-with-start": () => import("@/content/docs/shell-with-start.mdx"),
  curl: () => import("@/content/docs/curl.mdx"),
  cron: () => import("@/content/docs/cron.mdx"),
  python: () => import("@/content/docs/python.mdx"),
  ruby: () => import("@/content/docs/ruby.mdx"),
  php: () => import("@/content/docs/php.mdx"),
  go: () => import("@/content/docs/go.mdx"),
  node: () => import("@/content/docs/node.mdx"),
  powershell: () => import("@/content/docs/powershell.mdx"),
  arduino: () => import("@/content/docs/arduino.mdx"),
  alerts: () => import("@/content/docs/alerts.mdx"),
  email: () => import("@/content/docs/email.mdx"),
  slack: () => import("@/content/docs/slack.mdx"),
  discord: () => import("@/content/docs/discord.mdx"),
  telegram: () => import("@/content/docs/telegram.mdx"),
  webhook: () => import("@/content/docs/webhook.mdx"),
  ntfy: () => import("@/content/docs/ntfy.mdx"),
  pagerduty: () => import("@/content/docs/pagerduty.mdx"),
  "microsoft-teams": () => import("@/content/docs/microsoft-teams.mdx"),
  apprise: () => import("@/content/docs/apprise.mdx"),
  reports: () => import("@/content/docs/reports.mdx"),
  projects: () => import("@/content/docs/projects.mdx"),
  badges: () => import("@/content/docs/badges.mdx"),
  "api-keys": () => import("@/content/docs/api-keys.mdx"),
  "management-api": () => import("@/content/docs/management-api.mdx"),
};

for (const page of allDocsPages()) {
  if (!(page.slug in loaders)) {
    throw new Error(`Handbook page has no MDX file: ${page.slug || "overview"}`);
  }
}

export function loadDoc(slug: string): Promise<{ default: MDXContent }> {
  const load = loaders[slug];
  if (!load) {
    throw new Error(`Handbook page has no MDX file: ${slug || "overview"}`);
  }
  return load();
}
