import type { AuthMode } from "@/features/auth/types";

export type CredentialField = "name" | "email" | "password";
export type FieldErrors = Partial<Record<CredentialField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const email = input.email.trim();
  if (email.length === 0) {
    errors.email = "Enter your email.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (input.password.length === 0) {
    errors.password = "Enter a password.";
  } else if (input.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (input.password.length > 128) {
    errors.password = "Use at most 128 characters.";
  }

  return errors;
}
