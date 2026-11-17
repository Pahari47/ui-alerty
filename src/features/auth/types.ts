import { ApiError } from "@/lib/api";

export type WorkspaceRole = "owner" | "member";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  picture_url: string | null;
};

export type AuthWorkspace = {
  id: string;
  name: string;
  role: WorkspaceRole;
  plan_name: string;
};

export type AuthSession = {
  user: AuthUser;
  workspace: AuthWorkspace;
};

export type AuthMode = "login" | "signup";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function httpsPicture(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("https://") || trimmed.length > 2048) return null;
  return trimmed;
}

export function parseSession(value: unknown): AuthSession {
  if (!isRecord(value) || !isRecord(value.user) || !isRecord(value.workspace)) {
    throw new ApiError(0, "Alertify returned an unexpected response.");
  }

  const { user, workspace } = value;
  const role = workspace.role;
  if (
    typeof user.id !== "string" ||
    typeof user.email !== "string" ||
    typeof user.name !== "string" ||
    typeof workspace.id !== "string" ||
    typeof workspace.name !== "string" ||
    typeof workspace.plan_name !== "string" ||
    (role !== "owner" && role !== "member")
  ) {
    throw new ApiError(0, "Alertify returned an unexpected response.");
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      picture_url: httpsPicture(user.picture_url),
    },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      role,
      plan_name: workspace.plan_name,
    },
  };
}
