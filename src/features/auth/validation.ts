import type { AuthMode } from "@/features/auth/types";

export type CredentialField = "name" | "email" | "password";
export type FieldErrors = Partial<Record<CredentialField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (trimmed.length === 0) return "Enter your email.";
  if (!EMAIL_PATTERN.test(trimmed)) return "Enter a valid email address.";
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (password.length === 0) return "Enter a password.";
  if (password.length < 8) return "Use at least 8 characters.";
  if (password.length > 128) return "Use at most 128 characters.";
  return undefined;
}

export function validateCredentials(input: {
  mode: AuthMode;
  name: string;
  email: string;
  password: string;
}): FieldErrors {
  const errors: FieldErrors = {};

  if (input.mode === "signup" && input.name.trim().length === 0) {
    errors.name = "Enter your name.";
  }

  const emailError = validateEmail(input.email);
  if (emailError) errors.email = emailError;

  const passwordError = validatePassword(input.password);
  if (passwordError) errors.password = passwordError;

  return errors;
}
