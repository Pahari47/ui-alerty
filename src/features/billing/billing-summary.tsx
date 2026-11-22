"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Crown, History, Rocket } from "lucide-react";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { historyLabel } from "@/features/billing/format";
import { getBilling } from "@/features/billing/api";
import type { PlanCode } from "@/features/billing/types";
import { useClientResource } from "@/lib/use-client-resource";
import { formatLocal } from "@/lib/time";

function subscribe(): () => void {
  return () => {};
}

function markedPlan(code: PlanCode, name: string): boolean {
  const label = name.trim().toLowerCase();
  return code === "pro" || code === "agency" || label === "pro" || label === "max";
}

export function BillingSummary() {
  const { state, retry } = useClientResource(getBilling);
  const ready = state.status === "ready" ? state.data : null;
  const name = ready ? ready.plan.name.trim() : "";
  const usage = ready?.usage ?? null;

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold text-text">Spend</h2>
        <p className="mt-1 max-w-[65ch] text-sm leading-6 text-text-muted">
          Plan and usage for this workspace.
        </p>
      </div>
      {state.status === "loading" ? <LoadingSkeleton label="Loading billing" rows={2} /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {ready && usage === null ? (
        <ErrorState message="Billing did not include monitor usage." onRetry={retry} />
      ) : null}
      {ready && usage ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-8 gap-y-5 lg:grid-cols-4">
            <div className="min-w-0">
              <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">Plan</dt>
              <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-text">
                {markedPlan(ready.plan.code, name) ? (
                  <Crown aria-hidden="true" className="size-3.5 text-warning" strokeWidth={1.75} />
                ) : null}
                <span className="break-words">{name || ready.plan.code}</span>
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">Reset date</dt>
              <dd className="mt-1">
                <ResetDate value={ready.subscription?.current_period_ends_at ?? null} />
              </dd>
            </div>
            <UsageRemaining used={usage.monitors} max={ready.plan.max_monitors} />
            <div className="min-w-0">
              <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">History</dt>
              <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-text">
                <History aria-hidden="true" className="size-3.5 shrink-0 text-text-muted" strokeWidth={1.75} />
                <span className="tabular-nums">{historyLabel(ready.plan.history_retention_days)}</span>
              </dd>
            </div>
          </dl>
          {name !== "MAX" ? (
            <Link
              href="/pricing"
              prefetch={false}
              className="inline-flex min-h-8 w-fit shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-muted"
            >
              <Rocket aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              Upgrade
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function ResetDate({ value }: { value: string | null }) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  if (!value) return <span className="text-sm text-text-muted">—</span>;
  if (!ready) {
    return <span aria-hidden="true" className="inline-block h-3 w-28 rounded-sm bg-surface-muted" />;
  }
  return (
    <time dateTime={value} className="text-sm text-text tabular-nums">
      {formatLocal(value)}
    </time>
  );
}

function UsageRemaining({ used, max }: { used: number; max: number }) {
  const remaining = Math.max(0, max - used);
  const ratio = max > 0 ? Math.min(1, remaining / max) : 0;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">Usage remaining</dt>
      <dd className="mt-1 flex max-w-40 flex-col gap-1.5">
        <span className="text-sm text-text tabular-nums">{remaining} remaining</span>
        <span className="block h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round(ratio * 100)}%` }} />
        </span>
      </dd>
    </div>
  );
}
