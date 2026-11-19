"use client";

import { useEffect, useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { CodeRow } from "@/components/ui/code-row";
import { cx } from "@/components/ui/cx";
import { controlClass } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { BadgePageData, BadgeRow } from "@/features/badges/badge-list";
import {
  badgeFormatUrl,
  badgeHtml,
  badgeMarkdown,
  badgeSvgUrl,
  badgeToken,
  type BadgeFormat,
} from "@/features/badges/snippets";
import {
  loadBadgeResponse,
  type BadgeJson,
  type BadgePayloadFormat,
  type BadgeShields,
} from "@/features/badges/response";
import { isAbortError } from "@/lib/api";
import { messageOf } from "@/lib/use-client-resource";

const STATE_NOTE =
  "Up means every matching monitor is new, up, or paused. Down means at least one matching monitor is down. No monitors means that project or tag has no monitors.";

const SCOPES = [
  { id: "project", label: "A project", rows: "projects" },
  { id: "tag", label: "A tag", rows: "tags" },
  { id: "monitor", label: "A monitor", rows: "monitors" },
] as const;

type Scope = (typeof SCOPES)[number]["id"];

const FORMATS: ReadonlyArray<{ value: BadgeFormat; label: string }> = [
  { value: "svg", label: "SVG" },
  { value: "json", label: "JSON" },
  { value: "shields", label: "Shields.io" },
];

const FORMAT_URL_LABEL: Record<BadgeFormat, string> = {
  svg: "Badge URL",
  json: "JSON URL",
  shields: "Shields.io URL",
};

export function BadgeGenerator({ data }: { data: BadgePageData }) {
  const scopeName = useId();
  const formatName = useId();
  const [scopeChoice, setScopeChoice] = useState<Scope | null>(null);
  const [targets, setTargets] = useState<Partial<Record<Scope, string>>>({});
  const [format, setFormat] = useState<BadgeFormat>("svg");

  const scope =
    scopeChoice && rowsFor(data, scopeChoice).length > 0 ? scopeChoice : firstScope(data);

  if (!scope) {
    return <p className="text-sm leading-6 text-text-muted">Nothing to badge yet.</p>;
  }

  const rows = rowsFor(data, scope);
  const target = rows.find((row) => row.key === targets[scope]) ?? rows[0];
  if (!target) {
    return <p className="text-sm leading-6 text-text-muted">Nothing to badge yet.</p>;
  }

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(18rem,26rem)_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="flex min-w-0 flex-col gap-8">
          <ScopeChoices
            data={data}
            scope={scope}
            name={scopeName}
            targets={targets}
            onScope={setScopeChoice}
            onTarget={(nextScope, key) => {
              setScopeChoice(nextScope);
              setTargets((current) => ({ ...current, [nextScope]: key }));
            }}
          />
          <ChoiceGroup
            legend="Format"
            name={formatName}
            value={format}
            options={FORMATS}
            onChange={setFormat}
          />
        </div>
        <BadgeResult target={target} format={format} />
      </div>
      <p className="max-w-[65ch] text-sm leading-6 text-text-muted">{STATE_NOTE}</p>
    </div>
  );
}

function ScopeChoices({
  data,
  scope,
  name,
  targets,
  onScope,
  onTarget,
}: {
  data: BadgePageData;
  scope: Scope;
  name: string;
  targets: Partial<Record<Scope, string>>;
  onScope: (scope: Scope) => void;
  onTarget: (scope: Scope, key: string) => void;
}) {
  const baseId = useId();

  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="text-sm font-medium text-text">Badge for</legend>
      <div className="flex flex-col gap-2">
        {SCOPES.map((item) => {
          const rows = data[item.rows];
          const empty = rows.length === 0;
          const active = item.id === scope;
          const radioId = `${baseId}-${item.id}`;
          const labelId = `${radioId}-label`;
          return (
            <div key={item.id} className="flex min-w-0 items-center gap-3">
              <label
                htmlFor={radioId}
                className={cx(
                  "inline-flex min-h-11 w-[7.75rem] shrink-0 items-center gap-3 text-sm font-medium",
                  empty ? "cursor-not-allowed text-text-muted" : "cursor-pointer text-text",
                )}
              >
                <input
                  id={radioId}
                  type="radio"
                  name={name}
                  value={item.id}
                  checked={active}
                  disabled={empty}
                  className="size-4 shrink-0 accent-accent disabled:cursor-not-allowed"
                  onChange={() => {
                    onScope(item.id);
                  }}
                />
                <span id={labelId}>{item.label}</span>
              </label>
              <div className="min-w-0 flex-1">
                <select
                  aria-labelledby={labelId}
                  name={`badge-${item.id}`}
                  value={selectedKey(rows, targets[item.id])}
                  disabled={empty || !active}
                  className={controlClass}
                  onChange={(event) => {
                    onTarget(item.id, event.target.value);
                  }}
                >
                  {rows.map((row) => (
                    <option key={row.key} value={row.key}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

function BadgeResult({ target, format }: { target: BadgeRow; format: BadgeFormat }) {
  const svgUrl = badgeSvgUrl(target.url);
  const formatUrl = badgeFormatUrl(target.url, format);
  const token = badgeToken(target.url);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Badge hosts come from the API, so this cannot go through next/image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={svgUrl} alt={`${target.name} status`} className="h-5 w-auto max-w-full self-start" />
      {format === "svg" ? (
        <div className="flex min-w-0 flex-col gap-4">
          <CodeRow label="Badge URL" code={svgUrl} appearance="light" scroll />
          <CodeRow label="HTML" code={badgeHtml(target.name, target.url)} appearance="light" scroll />
          <CodeRow
            label="Markdown"
            code={badgeMarkdown(target.name, target.url)}
            appearance="light"
            scroll
          />
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-4">
          <CodeRow label={FORMAT_URL_LABEL[format]} code={formatUrl} appearance="light" scroll />
          {token ? (
            <BadgeResponse token={token} format={format} />
          ) : (
            <p role="alert" className="text-sm leading-6 text-text">
              This badge URL has no token.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ChoiceGroup<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string; disabled?: boolean }>;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="text-sm font-medium text-text">{legend}</legend>
      <div className="flex flex-col">
        {options.map((option) => (
          <label
            key={option.value}
            className={cx(
              "inline-flex min-h-11 items-center gap-3 text-sm font-medium text-text",
              option.disabled && "cursor-not-allowed opacity-60",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              className="size-4 accent-accent disabled:cursor-not-allowed"
              onChange={() => {
                onChange(option.value);
              }}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type ResponseResult =
  | {
      token: string;
      format: BadgePayloadFormat;
      attempt: number;
      status: "ready";
      body: BadgeJson | BadgeShields;
    }
  | {
      token: string;
      format: BadgePayloadFormat;
      attempt: number;
      status: "error";
      message: string;
    };

function BadgeResponse({ token, format }: { token: string; format: BadgePayloadFormat }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ResponseResult | null>(null);
  const current =
    result && result.token === token && result.format === format && result.attempt === attempt
      ? result
      : null;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void loadBadgeResponse(token, format, controller.signal)
      .then((body) => {
        if (!active) return;
        setResult({ token, format, attempt, status: "ready", body });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        setResult({
          token,
          format,
          attempt,
          status: "error",
          message: messageOf(error, "Could not load the badge response."),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [token, format, attempt]);

  if (!current) return <ResponseSkeleton />;

  if (current.status === "error") {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="flex items-start gap-2 text-sm leading-6 text-text">
          <CircleAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-down"
            strokeWidth={1.75}
          />
          <span>{current.message}</span>
        </p>
        <Button
          type="button"
          onClick={() => {
            setAttempt((value) => value + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  return <CodeBlock label="Response" code={JSON.stringify(current.body, null, 2)} wrap />;
}

function ResponseSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-2">
      <p role="status" className="sr-only">
        Loading the badge response
      </p>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-9 w-16 rounded-md" />
      </div>
      <Skeleton className="h-32 w-full rounded-lg" />
    </div>
  );
}

function rowsFor(data: BadgePageData, scope: Scope): BadgeRow[] {
  const match = SCOPES.find((item) => item.id === scope);
  return match ? data[match.rows] : [];
}

function firstScope(data: BadgePageData): Scope | null {
  const match = SCOPES.find((item) => data[item.rows].length > 0);
  return match ? match.id : null;
}

function selectedKey(rows: BadgeRow[], key: string | undefined): string {
  if (rows.length === 0) return "";
  if (key && rows.some((row) => row.key === key)) return key;
  return rows[0].key;
}
