import { api } from "@/lib/api";
import { parseProject, parseProjects, type Project } from "@/features/projects/types";

export async function listProjects(signal?: AbortSignal): Promise<Project[]> {
  return parseProjects(await api("/v1/projects", { signal }));
}

export async function createProject(name: string): Promise<Project> {
  return parseProject(await api("/v1/projects", { method: "POST", json: { name } }));
}

export async function renameProject(id: string, name: string): Promise<Project> {
  return parseProject(
    await api(`/v1/projects/${encodeURIComponent(id)}`, {
      method: "PATCH",
      json: { name },
    }),
  );
}

export async function deleteProject(id: string): Promise<void> {
  await api(`/v1/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
}
