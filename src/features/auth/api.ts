import { api } from "@/lib/api";
import { parseSession, type AuthSession } from "@/features/auth/types";

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSession> {
  return parseSession(
    await api("/v1/auth/signup", { method: "POST", json: input }),
  );
}

export async function logIn(input: {
  email: string;
  password: string;
}): Promise<AuthSession> {
  return parseSession(
    await api("/v1/auth/login", { method: "POST", json: input }),
  );
}

export async function signInWithGoogle(credential: string): Promise<AuthSession> {
  return parseSession(
    await api("/v1/auth/google", { method: "POST", json: { credential } }),
  );
}

export async function requestPasswordReset(email: string): Promise<void> {
  await api("/v1/auth/forgot", { method: "POST", json: { email } });
}

export async function resetPassword(input: {
  token: string;
  password: string;
}): Promise<AuthSession> {
  return parseSession(
    await api("/v1/auth/reset", { method: "POST", json: input }),
  );
}

export async function verifyEmail(token: string): Promise<void> {
  await api("/v1/auth/verify", { method: "POST", json: { token } });
}

export async function getMe(init?: {
  cookie?: string;
  signal?: AbortSignal;
}): Promise<AuthSession> {
  return parseSession(await api("/v1/auth/me", init));
}

export async function logOut(): Promise<void> {
  await api("/v1/auth/logout", { method: "POST" });
}
