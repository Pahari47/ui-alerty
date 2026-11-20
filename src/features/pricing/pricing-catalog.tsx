"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { cx } from "@/components/ui/cx";
import { billingLocation, getBilling, startCheckout } from "@/features/billing/api";
import {
  checkLabel,
  historyLabel,
  includedChannels,
  joinNames,
} from "@/features/billing/format";
import type { BillingInterval, BillingState, PaidPlan, PlanCode } from "@/features/billing/types";
import { Logo } from "@/features/brand/logo";
import { navLinkClass, wordmarkClass } from "@/features/marketing/classes";
import { SiteNav } from "@/features/marketing/site-nav";
import { listPlans } from "@/features/pricing/api";
import {
  formatPlanPrice,
  monitorFact,
  orderedPlans,
  periodLabel,
  planRank,
  priceCents,
  yearlyDiscountLabel,
} from "@/features/pricing/format";
import type { CatalogPlan } from "@/features/pricing/types";
import { ApiError, isAbortError } from "@/lib/api";
import { messageOf } from "@/lib/use-client-resource";

const INTERVALS: readonly BillingInterval[] = ["month", "year"];

type PlansState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: CatalogPlan[] };

type AccountState =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "error"; message: string }
  | { status: "ready"; billing: BillingState };

function isPaidPlan(code: PlanCode): code is PaidPlan {
  return code === "pro" || code === "agency";
}

function activeMessage(billing: BillingState, plans: readonly CatalogPlan[]): string {
  if (billing.plan.code === "free") return "Payment is processing.";
  const fromCatalog = plans.find((plan) => plan.code === billing.plan.code)?.name.trim();
  const name = fromCatalog || billing.plan.name.trim();
  return name ? `${name} is active.` : "This plan is active.";
}

export function PricingCatalog() {
  const searchParams = useSearchParams();
  const checkoutSuccess = searchParams.get("checkout") === "success";
  const periodName = useId();
  const [attempt, setAttempt] = useState(0);
  const [plansState, setPlansState] = useState<PlansState>({ status: "loading" });
  const [account, setAccount] = useState<AccountState>({ status: "loading" });
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [pendingPlan, setPendingPlan] = useState<PaidPlan | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const pendingRef = useRef<PaidPlan | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listPlans(controller.signal)
      .then((plans) => {
        if (!active) return;
        setPlansState({ status: "ready", data: plans });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        setPlansState({ status: "error", message: messageOf(error) });
      });

    getBilling(controller.signal)
      .then((billing) => {
        if (!active) return;
        setAccount({ status: "ready", billing });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          setAccount({ status: "guest" });
          return;
        }
        setAccount({ status: "error", message: messageOf(error) });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, checkoutSuccess]);

  function retry() {
    requestRef.current += 1;
    pendingRef.current = null;
    setPendingPlan(null);
    setActionError(null);
    setPlansState({ status: "loading" });
    setAccount({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  async function refreshSignedIn() {
    const [plans, billing] = await Promise.all([listPlans(), getBilling()]);
    setPlansState({ status: "ready", data: plans });
    setAccount({ status: "ready", billing });
  }

  function upgrade(plan: PaidPlan) {
    if (pendingRef.current) return;
    const selected = interval;
    pendingRef.current = plan;
    setPendingPlan(plan);
    setActionError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    void (async () => {
      try {
        const url = await startCheckout(plan, selected);
        if (request !== requestRef.current) return;
        if (url) {
          window.location.assign(billingLocation(url));
          return;
        }
        await refreshSignedIn();
      } catch (caught) {
        if (request !== requestRef.current) return;
        setActionError(messageOf(caught));
      } finally {
        if (request !== requestRef.current) return;
        pendingRef.current = null;
        setPendingPlan(null);
      }
    })();
  }

  const plans = plansState.status === "ready" ? orderedPlans(plansState.data) : [];
  const discount = plansState.status === "ready" ? yearlyDiscountLabel(plansState.data) : null;
  const signedIn = account.status === "ready" ? account.billing : null;
  const notice =
    checkoutSuccess && signedIn ? activeMessage(signedIn, plans) : null;

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <SiteNav />
      <main className="flex-1">
        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col px-4 py-10 sm:px-6 sm:py-14">
          <h1 className="text-page font-semibold tracking-tight text-text">Pricing</h1>
          <p className="mt-2 max-w-[65ch] text-sm leading-6 text-text-muted">
            Monitor limits, history, and price for each plan.
          </p>

          {plansState.status === "loading" ? <PricingSkeleton /> : null}
          {plansState.status === "error" ? (
            <div className="mt-8">
              <ErrorState message={plansState.message} onRetry={retry} />
            </div>
          ) : null}
          {plansState.status === "ready" && plans.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="No plans to show"
                description="Alerty did not return any plans."
                action={
                  <Button type="button" onClick={retry}>
                    Try again
                  </Button>
                }
              />
            </div>
          ) : null}
          {plansState.status === "ready" && plans.length > 0 ? (
            <>
              {account.status === "error" ? (
                <div className="mt-6">
                  <ErrorState message={account.message} onRetry={retry} />
                </div>
              ) : null}
              {notice ? (
                <p role="status" className="mt-6 max-w-[65ch] text-sm leading-6 text-text">
                  {notice}
                </p>
              ) : null}
              {actionError ? (
                <p
                  role="alert"
                  className="mt-6 flex max-w-[65ch] items-start gap-2 text-sm font-medium text-text"
                >
                  <CircleAlert
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-down"
                    strokeWidth={1.75}
                  />
                  <span>{actionError}</span>
                </p>
              ) : null}

              <fieldset className="mt-8 border-0 p-0" disabled={pendingPlan !== null}>
                <legend className="sr-only">Billing period</legend>
                <div
                  role="radiogroup"
                  aria-label="Billing period"
                  className="inline-flex max-w-full flex-wrap rounded-lg border border-border bg-surface p-1"
                >
                  {INTERVALS.map((value) => {
                    const selected = interval === value;
                    return (
                      <label
                        key={value}
                        className={cx(
                          "inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-150 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent",
                          selected ? "bg-surface-muted text-text" : "text-text-muted hover:text-text",
                        )}
                      >
                        <input
                          type="radio"
                          name={periodName}
                          value={value}
                          checked={selected}
                          className="sr-only"
                          onChange={() => {
                            setInterval(value);
                            setActionError(null);
                          }}
                        />
                        {value === "month" ? "Monthly" : "Yearly"}
                        {value === "year" && discount ? (
                          <span className="font-normal text-text">{discount}</span>
                        ) : null}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="mt-6 overflow-hidden rounded-lg border border-border bg-surface md:grid md:grid-cols-3">
                {plans.map((plan, index) => (
                  <PlanColumn
                    key={plan.code}
                    plan={plan}
                    interval={interval}
                    divided={index > 0}
                    billing={signedIn}
                    pendingPlan={pendingPlan}
                    onUpgrade={upgrade}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/" className={`${wordmarkClass} shrink-0`}>
              <Logo height={32} />
            </Link>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-1">
              <Link href="/pricing" className={navLinkClass} aria-current="page">
                Pricing
              </Link>
              <Link href="/privacy" className={navLinkClass}>
                Privacy policy
              </Link>
              <Link href="/terms" className={navLinkClass}>
                Terms of service
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}

function PlanColumn({
  plan,
  interval,
  divided,
  billing,
  pendingPlan,
  onUpgrade,
}: {
  plan: CatalogPlan;
  interval: BillingInterval;
  divided: boolean;
  billing: BillingState | null;
  pendingPlan: PaidPlan | null;
  onUpgrade: (plan: PaidPlan) => void;
}) {
  const current = billing !== null && billing.plan.code === plan.code;
  const higher =
    billing !== null &&
    isPaidPlan(plan.code) &&
    planRank(plan.code) > planRank(billing.plan.code);
  const facts = [
    { id: "monitors", text: monitorFact(plan.max_monitors) },
    { id: "interval", text: `Every ${checkLabel(plan.min_interval_seconds)}` },
    { id: "history", text: `${historyLabel(plan.history_retention_days)} of history` },
    { id: "channels", text: joinNames(includedChannels(plan.allowed_channels)) },
  ];
  const amount = formatPlanPrice(priceCents(plan, interval));
  const pending = pendingPlan === plan.code;

  return (
    <article
      aria-current={current ? "true" : undefined}
      className={cx(
        "flex min-w-0 flex-col",
        divided && "border-t border-border md:border-t-0 md:border-l",
        current && "bg-accent-soft ring-1 ring-inset ring-accent",
      )}
    >
      <header className="px-5 pt-6 pb-5">
        <h2 className="text-xl font-semibold text-text">{plan.name}</h2>
        <p className="mt-3 flex items-baseline gap-1.5 text-text">
          <span className="text-page font-semibold tabular-nums">{amount}</span>
          <span className="text-sm text-text-muted">/ {periodLabel(interval)}</span>
        </p>
      </header>
      <ul className="border-t border-border">
        {facts.map((fact) => (
          <li
            key={fact.id}
            className="border-b border-border px-5 py-3 text-sm leading-6 text-text tabular-nums last:border-b-0"
          >
            {fact.text}
          </li>
        ))}
      </ul>
      {current ? (
        <p className="mt-auto border-t border-border px-5 py-4 text-sm font-medium text-brand-text">
          Current plan
        </p>
      ) : null}
      {higher ? (
        <div className="mt-auto border-t border-border px-5 py-4">
          <Button
            type="button"
            className="w-full"
            pending={pending}
            pendingLabel="Upgrading"
            disabled={pendingPlan !== null && !pending}
            onClick={() => {
              if (isPaidPlan(plan.code)) onUpgrade(plan.code);
            }}
          >
            Upgrade
          </Button>
        </div>
      ) : null}
    </article>
  );
}

function PricingSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mt-8 overflow-hidden rounded-lg border border-border md:grid md:grid-cols-3"
    >
      <p role="status" className="sr-only">
        Loading plans
      </p>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className={cx(
            "flex flex-col gap-4 px-5 py-6",
            index > 0 && "border-t border-border md:border-t-0 md:border-l",
          )}
        >
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-4 w-full" />
        </div>
      ))}
    </div>
  );
}
