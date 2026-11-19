"use client";

import { CodeRow } from "@/components/ui/code-row";
import { Page, PageHeader } from "@/components/ui/page";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { useClientResource } from "@/lib/use-client-resource";
import { listMonitors } from "@/features/monitors/api";
import type { Monitor } from "@/features/monitors/types";
import { listProjects } from "@/features/projects/api";

type BadgeRow = {
  key: string;
  name: string;
  url: string;
};

type BadgePageData = {
  monitors: BadgeRow[];
  projects: BadgeRow[];
  tags: BadgeRow[];
};

const GROUPS: Array<{ key: keyof BadgePageData; title: string }> = [
  { key: "monitors", title: "Monitors" },
  { key: "projects", title: "Projects" },
  { key: "tags", title: "Tags" },
];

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
  const { state, retry } = useClientResource(loadBadges);

  return (
    <Page>
      <PageHeader
        title="Badges"
        description="Status images for monitors, projects, and tags."
      />
      {state.status === "loading" ? <LoadingSkeleton label="Loading badges" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? <BadgeGroups data={state.data} /> : null}
    </Page>
  );
}

function BadgeGroups({ data }: { data: BadgePageData }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      {GROUPS.map((group, index) => (
        <BadgeGroup
          key={group.key}
          title={group.title}
          rows={data[group.key]}
          divided={index > 0}
        />
      ))}
    </div>
  );
}

function BadgeGroup({
  title,
  rows,
  divided,
}: {
  title: string;
  rows: BadgeRow[];
  divided: boolean;
}) {
  return (
    <section className={divided ? "border-t border-border" : undefined} aria-label={title}>
      <h2 className="px-4 pt-4 text-xl font-semibold text-text sm:px-5">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-4 py-4 text-sm text-text-muted sm:px-5">Nothing to badge yet.</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <BadgeEntry key={row.key} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}

function BadgeEntry({ row }: { row: BadgeRow }) {
  return (
    <li className="flex flex-col gap-3 border-t border-border px-4 py-4 sm:px-5">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <p className="min-w-0 text-sm font-medium break-words text-text">{row.name}</p>
        {/* Badge hosts come from the API, so this cannot go through next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={row.url} alt={`${row.name} badge`} className="h-5 w-auto max-w-full" />
      </div>
      <CodeRow label="Badge URL" code={row.url} appearance="light" />
    </li>
  );
}
