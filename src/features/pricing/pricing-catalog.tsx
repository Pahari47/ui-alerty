"use client";

import { Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CircleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { cx } from "@/components/ui/cx";
import { billingLocation, confirmCheckout, getBilling, startCheckout } from "@/features/billing/api";
import {
  checkLabel,
  historyLabel,
  includedChannels,
  joinNames,
} from "@/features/billing/format";
import type { BillingInterval, BillingState, PaidPlan, PlanCode } from "@/features/billing/types";
import { getMe } from "@/features/auth/api";
import { dashboardFont } from "@/features/auth/dashboard-font";
import {
  DashboardHeader,
  DashboardPageRow,
  DashboardSidebarRoot,
} from "@/features/auth/dashboard-sidebar";
import type { AuthSession } from "@/features/auth/types";
import { Logo } from "@/features/brand/logo";
import { inlineLinkClass, navLinkClass, wordmarkClass } from "@/features/marketing/classes";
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

export type PricingInitial =
  | { status: "ready"; plans: CatalogPlan[] }
  | { status: "error"; message: string };

type PlansState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: CatalogPlan[] };

type AccountState =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "error"; message: string }
  | { status: "ready"; billing: BillingState };

type SessionState =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "error"; message: string }
  | { status: "ready"; session: AuthSession };

type CheckoutHandlers = {
  onBilling: (billing: BillingState) => void;
  onBillingError: (message: string) => void;
  onConfirmed: (billing: BillingState) => void;
  onConfirmFailed: (message: string) => void;
  onGuest: () => void;
  onCheckoutSuccess: (success: boolean) => void;
};

function isPaidPlan(code: PlanCode): code is PaidPlan {
  return code === "pro" || code === "agency";
}

function channelDetail(codes: readonly string[]): string {
  const names = includedChannels(codes);
  if (names.length === 0) return "This plan does not send a late ping anywhere.";
  return `Where a late ping is sent: ${joinNames(names)}.`;
}

function activeMessage(billing: BillingState, plans: readonly CatalogPlan[]): string {
  if (billing.plan.code === "free") return "Payment is processing.";
  const fromCatalog = plans.find((plan) => plan.code === billing.plan.code)?.name.trim();
  const name = fromCatalog || billing.plan.name.trim();
  return name ? `${name} is active.` : "This plan is active.";
}

export function PricingCatalog({ initial }: { initial: PricingInitial }) {
  const searchName = useId();
  const [attempt, setAttempt] = useState(0);
  const [plansState, setPlansState] = useState<PlansState>(
    initial.status === "ready"
      ? { status: "ready", data: initial.plans }
      : { status: "error", message: initial.message },
  );
  const [sessionState, setSessionState] = useState<SessionState>({ status: "loading" });
  const [account, setAccount] = useState<AccountState>({ status: "loading" });
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [pendingPlan, setPendingPlan] = useState<PaidPlan | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmFailed, setConfirmFailed] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const pendingRef = useRef<PaidPlan | null>(null);
  const requestRef = useRef(0);
  const sessionRef = useRef(sessionState);
  const pendingBilling = useRef<BillingState | null>(null);
  const pendingAccountError = useRef<string | null>(null);
  const confirmLock = useRef(false);
  const handlersRef = useRef<CheckoutHandlers>({
    onBilling: () => {},
    onBillingError: () => {},
    onConfirmed: () => {},
    onConfirmFailed: () => {},
    onGuest: () => {},
    onCheckoutSuccess: () => {},
  });

  useLayoutEffect(() => {
    sessionRef.current = sessionState;
    handlersRef.current = {
      onBilling(billing) {
        if (confirmLock.current) return;
        const session = sessionRef.current;
        if (session.status === "guest" || session.status === "error") return;
        if (session.status === "loading") {
          pendingBilling.current = billing;
          pendingAccountError.current = null;
          return;
        }
        setAccount({ status: "ready", billing });
      },
      onBillingError(message) {
        if (confirmLock.current) return;
        const session = sessionRef.current;
        if (session.status === "guest" || session.status === "error") return;
        if (session.status === "loading") {
          pendingAccountError.current = message;
          return;
        }
        setAccount({ status: "error", message });
      },
      onConfirmed(billing) {
        confirmLock.current = true;
        pendingBilling.current = null;
        pendingAccountError.current = null;
        setConfirmFailed(false);
        setActionError(null);
        setAccount({ status: "ready", billing });
      },
      onConfirmFailed(message) {
        setConfirmFailed(true);
        setActionError(message);
      },
      onGuest() {
        pendingBilling.current = null;
        pendingAccountError.current = null;
        if (sessionRef.current.status === "error") {
          setAccount({ status: "guest" });
          return;
        }
        sessionRef.current = { status: "guest" };
        setSessionState({ status: "guest" });
        setAccount({ status: "guest" });
      },
      onCheckoutSuccess(success) {
        setCheckoutSuccess(success);
      },
    };
  });

  useEffect(() => {
    if (attempt === 0) return;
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

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMe({ signal: controller.signal })
      .then((session) => {
        if (!active) return;
        const next = { status: "ready" as const, session };
        sessionRef.current = next;
        setSessionState(next);
        if (confirmLock.current) {
          pendingBilling.current = null;
          pendingAccountError.current = null;
          return;
        }
        if (pendingAccountError.current) {
          setAccount({ status: "error", message: pendingAccountError.current });
          pendingAccountError.current = null;
          pendingBilling.current = null;
          return;
        }
        if (pendingBilling.current) {
          setAccount({ status: "ready", billing: pendingBilling.current });
          pendingBilling.current = null;
        }
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        pendingBilling.current = null;
        pendingAccountError.current = null;
        if (error instanceof ApiError && error.status === 401) {
          sessionRef.current = { status: "guest" };
          setSessionState({ status: "guest" });
          setAccount({ status: "guest" });
          return;
        }
        const message = messageOf(error);
        sessionRef.current = { status: "error", message };
        setSessionState({ status: "error", message });
        setAccount({ status: "guest" });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  function retry() {
    confirmLock.current = false;
    pendingBilling.current = null;
    pendingAccountError.current = null;
    requestRef.current += 1;
    pendingRef.current = null;
    setPendingPlan(null);
    setActionError(null);
    setConfirmFailed(false);
    setCheckoutSuccess(false);
    setPlansState({ status: "loading" });
    setAccount({ status: "loading" });
    setSessionState({ status: "loading" });
    sessionRef.current = { status: "loading" };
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
  const signedInBilling = account.status === "ready" ? account.billing : null;
  const notice =
    checkoutSuccess && signedInBilling && !confirmFailed
      ? activeMessage(signedInBilling, plans)
      : null;
  const signedIn = sessionState.status === "ready" ? sessionState.session : null;

  const content = (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-page font-semibold tracking-tight text-text">Pricing</h1>
      <p className="mt-2 max-w-[65ch] text-sm leading-6 text-text-muted">
        How many jobs you can watch, how often they can check in, and where a late ping is sent.
      </p>
      <p className="mt-2 max-w-[65ch] text-sm leading-6 text-text-muted">
        <Link href="/cron-monitoring" className={inlineLinkClass}>
          cron monitoring
        </Link>{" "}
        is the crontab setup.{" "}
        <Link href="/docs/cron" className={inlineLinkClass}>
          cron
        </Link>{" "}
        has the schedule notes. The{" "}
        <Link href="/docs/pinging-api" className={inlineLinkClass}>
          heartbeat API reference
        </Link>{" "}
        lists the request.
      </p>

      {sessionState.status === "error" ? (
        <div className="mt-6">
          <ErrorState message={sessionState.message} onRetry={retry} />
        </div>
      ) : null}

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
              className="inline-flex max-w-full flex-wrap items-center rounded-full border border-border bg-surface-muted p-1"
            >
              {INTERVALS.map((value) => {
                const selected = interval === value;
                return (
                  <label
                    key={value}
                    className={cx(
                      "inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors duration-150 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent",
                      selected
                        ? "border border-accent bg-surface text-brand-text"
                        : "border border-transparent text-text-muted hover:text-text",
                    )}
                  >
                    <input
                      type="radio"
                      name={searchName}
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
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-brand-text">
                        {discount}
                      </span>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <PlanColumn
                key={plan.code}
                plan={plan}
                interval={interval}
                billing={signedInBilling}
                pendingPlan={pendingPlan}
                onUpgrade={upgrade}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );

  return (
    <DashboardSidebarRoot>
      <div
        className={cx(
          "flex min-h-dvh flex-col bg-bg text-text",
          signedIn && dashboardFont.className,
          signedIn && "antialiased",
        )}
      >
        {signedIn ? (
          <DashboardHeader
            workspaceName={signedIn.workspace.name}
            planName={signedIn.workspace.plan_name}
            userName={signedIn.user.name}
            email={signedIn.user.email}
            pictureUrl={signedIn.user.picture_url}
            documentLinks
          />
        ) : (
          <SiteNav />
        )}
        <DashboardPageRow key="page-row" showMenu={signedIn !== null} documentLinks>
          <main className="min-w-0 flex-1">
            {content}
            <Suspense fallback={null}>
              <PricingCheckout attempt={attempt} handlersRef={handlersRef} />
            </Suspense>
          </main>
        </DashboardPageRow>
        {signedIn ? null : <MarketingFooter />}
      </div>
    </DashboardSidebarRoot>
  );
}

function PricingCheckout({
  attempt,
  handlersRef,
}: {
  attempt: number;
  handlersRef: { current: CheckoutHandlers };
}) {
  const router = useRouter();
  const routerRef = useRef(router);
  const params = useSearchParams();
  const subscriptionParam = params.get("subscription_id");
  const subscriptionId =
    typeof subscriptionParam === "string" && subscriptionParam.length > 0 ? subscriptionParam : "";
  const checkoutSuccess = params.get("checkout") === "success";
  const confirmed = useRef<string | null>(null);
  const seenAttempt = useRef(attempt);

  useLayoutEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    handlersRef.current.onCheckoutSuccess(checkoutSuccess);
  }, [checkoutSuccess, handlersRef]);

  useEffect(() => {
    if (seenAttempt.current !== attempt) {
      seenAttempt.current = attempt;
      confirmed.current = null;
    }

    const controller = new AbortController();
    let active = true;

    if (confirmed.current && subscriptionId.length === 0) {
      return () => {
        active = false;
        controller.abort();
      };
    }

    void (async () => {
      try {
        if (subscriptionId.length > 0) {
          if (confirmed.current === subscriptionId) return;
          try {
            const billing = await confirmCheckout(subscriptionId, controller.signal);
            if (!active) return;
            confirmed.current = subscriptionId;
            handlersRef.current.onConfirmed(billing);
            routerRef.current.replace("/pricing?checkout=success", { scroll: false });
          } catch (error: unknown) {
            if (!active || isAbortError(error)) return;
            if (error instanceof ApiError && error.status === 401) {
              handlersRef.current.onGuest();
              return;
            }
            handlersRef.current.onConfirmFailed(messageOf(error));
            try {
              const billing = await getBilling(controller.signal);
              if (!active) return;
              handlersRef.current.onBilling(billing);
            } catch (billingError: unknown) {
              if (!active || isAbortError(billingError)) return;
              if (billingError instanceof ApiError && billingError.status === 401) {
                handlersRef.current.onGuest();
                return;
              }
              handlersRef.current.onBillingError(messageOf(billingError));
            }
          }
          return;
        }

        const billing = await getBilling(controller.signal);
        if (!active) return;
        handlersRef.current.onBilling(billing);
      } catch (error: unknown) {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          handlersRef.current.onGuest();
          return;
        }
        handlersRef.current.onBillingError(messageOf(error));
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, handlersRef, subscriptionId]);

  return null;
}

function MarketingFooter() {
  return (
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
  );
}

function PlanColumn({
  plan,
  interval,
  billing,
  pendingPlan,
  onUpgrade,
}: {
  plan: CatalogPlan;
  interval: BillingInterval;
  billing: BillingState | null;
  pendingPlan: PaidPlan | null;
  onUpgrade: (plan: PaidPlan) => void;
}) {
  const current = billing !== null && billing.plan.code === plan.code;
  const popular = plan.code === "pro";
  const higher =
    billing !== null &&
    isPaidPlan(plan.code) &&
    planRank(plan.code) > planRank(billing.plan.code);
  const facts = [
    {
      id: "monitors",
      title: monitorFact(plan.max_monitors),
      detail: "Jobs you can watch at the same time.",
    },
    {
      id: "interval",
      title: `Every ${checkLabel(plan.min_interval_seconds)}`,
      detail: "The fastest a job can check in. Faster than this is not allowed.",
    },
    {
      id: "history",
      title: `${historyLabel(plan.history_retention_days)} of history`,
      detail: "How long past pings stay listed.",
    },
    {
      id: "channels",
      title: "Alert channels",
      detail: channelDetail(plan.allowed_channels),
    },
  ];
  const amount = formatPlanPrice(priceCents(plan, interval));
  const pending = pendingPlan === plan.code;

  return (
    <article
      aria-current={current ? "true" : undefined}
      className={cx(
        "flex min-w-0 flex-col rounded-lg border bg-surface p-6",
        popular ? "border-accent" : "border-border",
      )}
    >
      <header>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-semibold text-text">{plan.name}</h2>
          {popular ? (
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-on-accent">
              Popular
            </span>
          ) : null}
        </div>
        <p className="mt-3 flex items-baseline gap-1.5 text-text">
          <span className="text-page font-semibold tabular-nums">{amount}</span>
          <span className="text-sm text-text-muted">/ {periodLabel(interval)}</span>
        </p>
      </header>
      <ul className="mt-6 flex flex-col gap-4">
        {facts.map((fact) => (
          <li key={fact.id} className="flex gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent"
            >
              <Check className="size-2.5" strokeWidth={3} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-text">{fact.title}</p>
              <p className="mt-0.5 text-sm leading-6 text-text-muted">{fact.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      {current || higher ? (
        <div className="mt-auto pt-6">
          {current ? <p className="text-sm font-medium text-brand-text">Current plan</p> : null}
          {higher ? (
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
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function PricingSkeleton() {
  return (
    <div className="mt-8">
      <p role="status" className="sr-only">
        Loading plans
      </p>
      <div aria-busy="true" className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
