import type {
  CreateMonitorBody,
  KeywordFilterBody,
  KeywordNoMatch,
  Schedule,
} from "@/features/monitors/types";

const TAG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_PATTERN = /^[a-z0-9_-]+$/;
const SLUG_MAX = 100;
const MAX_GRACE_MINUTES = 10080;
const MAX_INTERVAL_SECONDS = 2_592_000;

export type MonitorField =
  | "name"
  | "every"
  | "unit"
  | "expression"
  | "timezone"
  | "grace"
  | "tags"
  | "project_id"
  | "slug"
  | "description";

export type MonitorFieldErrors = Partial<Record<MonitorField, string>>;

export const MONITOR_FIELDS: readonly MonitorField[] = [
  "name",
  "every",
  "unit",
  "expression",
  "timezone",
  "grace",
  "tags",
  "project_id",
  "slug",
  "description",
];

export const SLUG_HINT = "Optional. Lowercase letters, numbers, hyphens, and underscores.";

export function readSlug(value: string): { slug: string | null } | { error: string } {
  const trimmed = value.trim();
  if (!trimmed) return { slug: null };
  if (trimmed.length > SLUG_MAX || !SLUG_PATTERN.test(trimmed)) {
    return { error: "Use lowercase letters, numbers, hyphens, and underscores." };
  }
  return { slug: trimmed };
}

export const DESCRIPTION_HINT =
  "Shown on the monitor page and in down and recovery alerts. Leave empty for no description.";

export const KEYWORD_FILTERING_NOTE =
  "Matching is case-sensitive. Failure is checked first, then success, then start. Separate keywords in one list with commas.";

const MAX_KEYWORD_LENGTH = 2000;

export const KEYWORD_FIELDS = [
  "keyword_filtering",
  "failure_keywords",
  "success_keywords",
  "start_keywords",
  "keyword_no_match",
] as const;

export type KeywordField = (typeof KEYWORD_FIELDS)[number];

export type KeywordFilterInput = {
  keyword_filtering: boolean;
  failure_keywords: string;
  success_keywords: string;
  start_keywords: string;
  keyword_no_match: KeywordNoMatch;
};

export function readKeywordFilters(input: KeywordFilterInput): {
  errors: Partial<Record<KeywordField, string>>;
  body: KeywordFilterBody | null;
} {
  const errors: Partial<Record<KeywordField, string>> = {};
  const failure_keywords = input.failure_keywords.trim();
  const success_keywords = input.success_keywords.trim();
  const start_keywords = input.start_keywords.trim();
  if (failure_keywords.length > MAX_KEYWORD_LENGTH) {
    errors.failure_keywords = "Failure keywords must be at most 2000 characters.";
  }
  if (success_keywords.length > MAX_KEYWORD_LENGTH) {
    errors.success_keywords = "Success keywords must be at most 2000 characters.";
  }
  if (start_keywords.length > MAX_KEYWORD_LENGTH) {
    errors.start_keywords = "Start keywords must be at most 2000 characters.";
  }
  if (Object.keys(errors).length > 0) return { errors, body: null };
  return {
    errors,
    body: {
      keyword_filtering: input.keyword_filtering,
      failure_keywords,
      success_keywords,
      start_keywords,
      keyword_no_match: input.keyword_no_match,
    },
  };
}

const MAX_DESCRIPTION_LENGTH = 2000;

export function readDescription(value: string): { description: string | null } | { error: string } {
  const trimmed = value.trim();
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    return { error: "Description must be at most 2000 characters." };
  }
  return { description: trimmed ? trimmed : null };
}

export type MonitorFormInput = {
  name: string;
  scheduleType: "interval" | "cron";
  every: string;
  unit: "minutes" | "hours";
  expression: string;
  timezone: string;
  graceMinutes: string;
  projectId: string;
  slug: string;
  tags: string;
  description: string;
};

function wholeNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) return null;
  return parsed;
}

function parseTags(value: string): { tags: string[] } | { error: string } {
  const parts = value
    .split(/[\s,]+/)
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0);
  if (parts.length > 10) return { error: "A monitor can have at most 10 tags." };
  const seen = new Set<string>();
  for (const tag of parts) {
    if (tag.length > 32 || !TAG_PATTERN.test(tag)) {
      return {
        error: "Tags are stored lowercased and must match ^[a-z0-9]+(?:-[a-z0-9]+)*$.",
      };
    }
    if (seen.has(tag)) return { error: "Tags must be unique." };
    seen.add(tag);
  }
  return { tags: parts };
}

export function validateMonitorForm(input: MonitorFormInput): {
  errors: MonitorFieldErrors;
  body: CreateMonitorBody | null;
} {
  const errors: MonitorFieldErrors = {};
  const name = input.name.trim();
  if (!name) errors.name = "Enter a name.";
  else if (name.length > 200) errors.name = "Name must be between 1 and 200 characters.";

  let schedule: Schedule | null = null;
  if (input.scheduleType === "interval") {
    const every = wholeNumber(input.every);
    const seconds =
      every === null ? null : input.unit === "hours" ? every * 3600 : every * 60;
    if (
      every === null ||
      every < 1 ||
      seconds === null ||
      seconds < 60 ||
      seconds > MAX_INTERVAL_SECONDS
    ) {
      errors.every = "Interval must be a whole number from 1 minute through 30 days.";
    } else {
      schedule = { type: "interval", every, unit: input.unit };
    }
  } else {
    const expression = input.expression.trim();
    const timezone = input.timezone.trim();
    if (!expression) errors.expression = "Enter a cron expression.";
    if (!timezone) errors.timezone = "Enter an IANA timezone, such as UTC.";
    if (expression && timezone) {
      schedule = { type: "cron", expression, timezone };
    }
  }

  const minutes = wholeNumber(input.graceMinutes);
  if (minutes === null || minutes < 0 || minutes > MAX_GRACE_MINUTES) {
    errors.grace = "Grace must be a whole number of minutes from 0 through 10080.";
  }

  if (!input.projectId) errors.project_id = "Choose a project.";

  const slug = readSlug(input.slug);
  if ("error" in slug) errors.slug = slug.error;

  const tags = parseTags(input.tags);
  if ("error" in tags) errors.tags = tags.error;

  const description = readDescription(input.description);
  if ("error" in description) errors.description = description.error;

  if (
    Object.keys(errors).length > 0 ||
    !schedule ||
    minutes === null ||
    "error" in slug ||
    "error" in tags ||
    "error" in description
  ) {
    return { errors, body: null };
  }

  return {
    errors,
    body: {
      name,
      grace_period_seconds: minutes * 60,
      project_id: input.projectId,
      tags: tags.tags,
      schedule,
      ...(slug.slug ? { slug: slug.slug } : {}),
      ...(description.description ? { description: description.description } : {}),
    },
  };
}
