"use client";

import Link from "next/link";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { historyLabel } from "@/features/billing/format";
import { getBilling } from "@/features/billing/api";
import { useClientResource } from "@/lib/use-client-resource";

export function BillingSummary() {
  const { state, retry } = useClientResource(getBilling);
  const ready = state.status === "ready" ? state.data : null;
  const name = ready ? ready.plan.name.trim() : "";
  const usage = ready?.usage ?? null;

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold text-text">Billing</h2>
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
        <>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-3">
            <Fact term="Plan" value={name || ready.plan.code} />
            <Fact
              term="Usage"
              value={`${usage.monitors} of ${ready.plan.max_monitors} monitors`}
            />
            <Fact term="History" value={historyLabel(ready.plan.history_retention_days)} />
          </dl>
          {name !== "MAX" ? (
            <Link
              href="/pricing"
              className="inline-flex min-h-11 w-fit items-center rounded-md text-sm font-medium text-accent transition-colors duration-150 hover:text-accent-hover"
            >
              Upgrade
            </Link>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">{term}</dt>
      <dd className="mt-1 text-sm break-words text-text tabular-nums">{value}</dd>
    </div>
  );
}
