import type { Monitor } from "@/features/monitors/types";
import type { Project } from "@/features/projects/types";

export type MonitorSection = {
  id: string;
  title: string;
  monitors: Monitor[];
};

export function groupMonitors(monitors: Monitor[], projects: Project[]): MonitorSection[] {
  const byProject = new Map<string, Monitor[]>();
  const ungrouped: Monitor[] = [];

  for (const monitor of monitors) {
    if (monitor.project_id === null) {
      ungrouped.push(monitor);
      continue;
    }
    const current = byProject.get(monitor.project_id);
    if (current) current.push(monitor);
    else byProject.set(monitor.project_id, [monitor]);
  }

  const sections: MonitorSection[] = [];
  for (const project of projects) {
    const items = byProject.get(project.id);
    if (!items || items.length === 0) continue;
    sections.push({ id: project.id, title: project.name, monitors: items });
    byProject.delete(project.id);
  }

  const leftovers = [...byProject.entries()].sort((left, right) => left[0].localeCompare(right[0]));
  for (const [id, items] of leftovers) {
    sections.push({ id, title: id, monitors: items });
  }

  if (ungrouped.length > 0) {
    sections.push({ id: "ungrouped", title: "Ungrouped", monitors: ungrouped });
  }
  return sections;
}

export function projectLabel(projects: Project[], projectId: string | null): string {
  if (projectId === null) return "No project";
  return projects.find((project) => project.id === projectId)?.name ?? projectId;
}
