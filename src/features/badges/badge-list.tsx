"use client";

import { Page, PageHeader } from "@/components/ui/page";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { BadgeGenerator } from "@/features/badges/badge-generator";
import { useClientResource } from "@/lib/use-client-resource";
import { listMonitors } from "@/features/monitors/api";
import type { Monitor } from "@/features/monitors/types";
import { listProjects } from "@/features/projects/api";

export type BadgeRow = {
  key: string;
  name: string;
  url: string;
};

export type BadgePageData = {
  monitors: BadgeRow[];
  projects: BadgeRow[];
  tags: BadgeRow[];
};

async function loadBadges(signal: AbortSignal): Promise<BadgePageData> {
  const [monitors, projects] = await Promise.all([listMonitors(signal), listProjects(signal)]);
  return {
    monitors: namedRows(monitors),
    projects: namedRows(projects),
    tags: tagRows(monitors),
  };
}

function namedRows(items: Array<{ id: string; name: string; badge_url: string }>): BadgeRow[] {
  return items
    .filter((item) => item.badge_url.length > 0)
    .map((item) => ({ key: item.id, name: item.name, url: item.badge_url }))
    .sort((left, right) => left.name.localeCompare(right.name) || left.key.localeCompare(right.key));
}

function tagRows(monitors: Monitor[]): BadgeRow[] {
  const urls = new Map<string, string>();
  for (const monitor of monitors) {
    for (const badge of monitor.tag_badges) {
      if (!badge.tag || badge.badge_url.length === 0 || urls.has(badge.tag)) continue;
      urls.set(badge.tag, badge.badge_url);
    }
  }
  return [...urls.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([tag, url]) => ({ key: tag, name: tag, url }));
}

export function BadgeList() {
  const { state, retry } = useClientResource("badges", loadBadges);

  return (
    <Page>
      <PageHeader
        title="Badges"
        description="Public status images for a README or a dashboard."
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading badges" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? <BadgeGenerator data={state.data} /> : null}
    </Page>
  );
}
