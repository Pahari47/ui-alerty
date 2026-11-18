import { isRecord, missing, requireString } from "@/lib/parse";

export type Project = {
  id: string;
  name: string;
  ping_key: string;
  badge_token: string;
  badge_url: string;
  created_at: string;
  updated_at: string;
};

export function parseProject(value: unknown): Project {
  if (!isRecord(value)) missing("project");
  return {
    id: requireString(value, "id"),
    name: requireString(value, "name"),
    ping_key: requireString(value, "ping_key"),
    badge_token: requireString(value, "badge_token"),
    badge_url: requireString(value, "badge_url"),
    created_at: requireString(value, "created_at"),
    updated_at: requireString(value, "updated_at"),
  };
}

export function parseProjects(value: unknown): Project[] {
  if (!Array.isArray(value)) missing("projects");
  return value.map((item) => parseProject(item));
}
