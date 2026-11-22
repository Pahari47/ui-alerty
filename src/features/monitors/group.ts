import type { Monitor } from "@/features/monitors/types";
import type { Project } from "@/features/projects/types";

export type MonitorSection = {
  id: string;
  title: string;
  monitors: Monitor[];
};

export function groupMonitors(monitors: readonly Monitor[]): MonitorSection[] {
  const byProject = new Map<string, { name: string | null; monitors: Monitor[] }>();
  const ungrouped: Monitor[] = [];

  for (const monitor of monitors) {
    if (monitor.project_id === null) {
      ungrouped.push(monitor);
      continue;
    }
    const current = byProject.get(monitor.project_id);
    if (current) {
      current.monitors.push(monitor);
      if (current.name === null && monitor.project_name !== null) current.name = monitor.project_name;
      continue;
    }
    byProject.set(monitor.project_id, { name: monitor.project_name, monitors: [monitor] });
  }

  const sections = [...byProject.entries()]
    .map(([id, group]) => ({ id, name: group.name, monitors: group.monitors }))
    .sort(
      (left, right) =>
        (left.name ?? "").localeCompare(right.name ?? "") || left.id.localeCompare(right.id),
    )
    .map((group) => ({
      id: group.id,
      title: group.name ?? group.id,
      monitors: group.monitors,
    }));

  if (ungrouped.length > 0) {
    sections.push({ id: "ungrouped", title: "Ungrouped", monitors: ungrouped });
  }
  return sections;
}

export function projectLabel(projects: Project[], projectId: string | null): string {
  if (projectId === null) return "No project";
  return projects.find((project) => project.id === projectId)?.name ?? projectId;
}
