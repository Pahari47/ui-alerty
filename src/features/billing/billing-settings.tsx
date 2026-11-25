"use client";

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { CircleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "@/components/ui/data-table";
import { Page, PageHeader } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { StatBlock } from "@/components/ui/stat-block";
import { ErrorState, LoadingSkeleton } from "@/components/ui/states";
import { billingLocation, getBilling, openPortal, startCheckout } from "@/features/billing/api";
import {
  billingUnconfigured,
  canManageBilling,
  checkLabel,
  formatUsd,
  historyLabel,
  includedChannels,
  intervalLabel,
  isCurrentProduct,
  joinNames,
  offerFor,
  offerUnavailable,
} from "@/features/billing/format";
import type { BillingInterval, BillingOffer, BillingState, PaidPlan } from "@/features/billing/types";
import { PAID_PLANS } from "@/features/billing/types";
import { listPlans } from "@/features/pricing/api";
import { paidPlanNames } from "@/features/pricing/format";
import { messageOf, useClientResource } from "@/lib/use-client-resource";
import { formatLocal } from "@/lib/time";

const INTERVALS: readonly BillingInterval[] = ["month", "year"];

function subscribe(): () => void {
  return () => {};
}

function PeriodEnd({ value }: { value: string }) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  if (!ready) {
    return (
      <time dateTime={value} className="inline-block align-middle">
        <span className="sr-only">{value}</span>
        <span aria-hidden="true" className="inline-block h-3 w-36 rounded-sm bg-surface-muted" />
      </time>
    );
  }
  return (
    <time dateTime={value} className="tabular-nums">
      {formatLocal(value)}
    </time>
  );
}

function actionLabel(
  billing: BillingState,
  plan: PaidPlan,
  interval: BillingInterval,
  name: string,
): string {
  if (isCurrentProduct(billing, plan, interval)) return "Current plan";
  if (billing.plan.code === plan) {
    return interval === "year" ? "Switch to yearly" : "Switch to monthly";
  }
  return `Choose ${name}`;
}

function pendingLabel(
  billing: BillingState,
  plan: PaidPlan,
  interval: BillingInterval,
  name: string,
): string {
  if (billing.plan.code === plan) {
    return interval === "year" ? "Switching to yearly" : "Switching to monthly";
  }
  return `Choosing ${name}`;
}

export function BillingSettings() {
  const searchParams = useSearchParams();
  const checkoutSuccess = searchParams.get("checkout") === "success";
  const { state, replace, retry } = useClientResource("billing", getBilling);
  const plansResource = useClientResource("plans", listPlans);
  const names =
    plansResource.state.status === "ready" ? paidPlanNames(plansResource.state.data) : null;

  return (
    <Page>
      <PageHeader title="Billing" description="Plan limits and payment for this workspace." />
      {state.status === "loading" ? <BillingSkeleton /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={retry} /> : null}
      {state.status === "ready" ? (
        <BillingLoaded
          billing={state.data}
          names={names}
          namesStatus={plansResource.state.status}
          namesMessage={plansResource.state.status === "error" ? plansResource.state.message : null}
          onRetryNames={plansResource.retry}
          checkoutSuccess={checkoutSuccess}
          onBilling={(billing) => {
            replace({ status: "ready", data: billing });
          }}
        />
      ) : null}
    </Page>
  );
}

function BillingSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-8">
      <p role="status" className="sr-only">
        Loading billing
      </p>
      <div className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-6 w-24" />
          </div>
        ))}
      </div>
      <Skeleton className="h-4 w-full max-w-md" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function BillingLoaded({
  billing,
  names,
  namesStatus,
  namesMessage,
  onRetryNames,
  checkoutSuccess,
  onBilling,
}: {
  billing: BillingState;
  names: Record<PaidPlan, string> | null;
  namesStatus: "loading" | "error" | "ready";
  namesMessage: string | null;
  onRetryNames: () => void;
  checkoutSuccess: boolean;
  onBilling: (billing: BillingState) => void;
}) {
  const periodName = useId();
  const noticeId = useId();
  const errorId = useId();
  const [interval, setInterval] = useState<BillingInterval>(billing.subscription?.interval ?? "month");
  const [pending, setPending] = useState<PaidPlan | "portal" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const pendingRef = useRef<PaidPlan | "portal" | null>(null);
  const requestRef = useRef(0);
  const unconfigured = billingUnconfigured(billing, interval);
  const manage = canManageBilling(billing);
  const channels = includedChannels(billing.plan.allowed_channels);

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  async function run(key: PaidPlan | "portal", task: () => Promise<void>) {
    if (pendingRef.current) return;
    pendingRef.current = key;
    setPending(key);
    setActionError(null);
    const request = requestRef.current + 1;
    requestRef.current = request;
    try {
      await task();
    } catch (caught) {
      if (request !== requestRef.current) return;
      setActionError(messageOf(caught));
    } finally {
      if (request !== requestRef.current) return;
      pendingRef.current = null;
      setPending(null);
    }
  }

  function choose(plan: PaidPlan) {
    const offer = offerFor(billing.offers, plan, interval);
    if (offerUnavailable(billing, offer) || isCurrentProduct(billing, plan, interval)) return;
    void run(plan, async () => {
      const url = await startCheckout(plan, interval);
      if (url) {
        window.location.assign(billingLocation(url));
        return;
      }
      onBilling(await getBilling());
    });
  }

  function manageBilling() {
    void run("portal", async () => {
      const url = await openPortal();
      window.location.assign(billingLocation(url));
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {checkoutSuccess && billing.plan.code === "free" ? (
        <p role="status" className="max-w-[65ch] text-sm leading-6 text-text">
          Payment is processing. This workspace is still on {billing.plan.name.trim() || "Free"}.
        </p>
      ) : null}
      {checkoutSuccess && billing.plan.code !== "free" ? (
        <p role="status" className="max-w-[65ch] text-sm leading-6 text-text">
          Payment received. This workspace is on {billing.plan.name.trim() || billing.plan.code}.
        </p>
      ) : null}
      {billing.subscription?.status === "past_due" ? (
        <p className="flex max-w-[65ch] items-start gap-2 text-sm leading-6 text-text">
          <CircleAlert aria-hidden="true" className="mt-1 size-4 shrink-0 text-warning" strokeWidth={1.75} />
          <span>The renewal failed. Access continues until it is resolved.</span>
        </p>
      ) : null}
      {billing.subscription?.cancel_at_period_end ? (
        <p className="max-w-[65ch] text-sm leading-6 text-text">
          {billing.subscription.current_period_ends_at ? (
            <>
              This paid plan lasts until <PeriodEnd value={billing.subscription.current_period_ends_at} />.
            </>
          ) : (
            "This paid plan lasts until the end of the current period."
          )}
        </p>
      ) : null}
      {actionError ? (
        <p id={errorId} role="alert" className="flex max-w-[65ch] items-start gap-2 text-sm font-medium text-text">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-down" strokeWidth={1.75} />
          <span>{actionError}</span>
        </p>
      ) : null}

      <section className="flex min-w-0 flex-col gap-5" aria-labelledby="current-plan">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="current-plan" className="text-xl font-semibold text-text">
            Current plan
          </h2>
          {manage ? (
            <Button
              type="button"
              variant="secondary"
              pending={pending === "portal"}
              pendingLabel="Opening billing portal"
              disabled={pending !== null && pending !== "portal"}
              aria-describedby={actionError ? errorId : undefined}
              onClick={manageBilling}
            >
              Manage billing
            </Button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
          <StatBlock label="Plan" value={billing.plan.name.trim() || billing.plan.code} />
          <StatBlock label="Monitor cap" value={billing.plan.max_monitors} />
          <StatBlock label="History" value={historyLabel(billing.plan.history_retention_days)} />
          <StatBlock label="Check" value={checkLabel(billing.plan.min_interval_seconds)} />
        </div>
        <p className="max-w-[65ch] text-sm leading-6 text-text">
          {channels.length === 0
            ? "This plan includes no alert channels."
            : `Alert channels: ${joinNames(channels)}.`}
        </p>
        {billing.subscription ? (
          <p className="text-sm leading-6 text-text-muted">
            Billed {intervalLabel(billing.subscription.interval)}.
          </p>
        ) : null}
      </section>

      <section className="flex min-w-0 flex-col gap-4" aria-labelledby="change-plan">
        <div>
          <h2 id="change-plan" className="text-xl font-semibold text-text">
            Change plan
          </h2>
          <p className="mt-1 max-w-[65ch] text-sm leading-6 text-text-muted">
            {names
              ? `${names.pro} and ${names.agency} are billed monthly or yearly. The limits above update after the plan changes.`
              : "Paid plans are billed monthly or yearly. The limits above update after the plan changes."}
          </p>
        </div>
        <fieldset className="flex min-w-0 flex-col gap-3 border-0 p-0" disabled={pending !== null}>
          <legend className="text-xs font-medium tracking-wide text-text-muted uppercase">
            Billing period
          </legend>
          <div className="flex flex-col">
            {INTERVALS.map((value) => (
              <label
                key={value}
                className="inline-flex min-h-11 items-center gap-3 text-sm font-medium text-text"
              >
                <input
                  type="radio"
                  name={periodName}
                  value={value}
                  checked={interval === value}
                  className="size-4 accent-accent disabled:cursor-not-allowed"
                  onChange={() => {
                    setInterval(value);
                    setActionError(null);
                  }}
                />
                {value === "month" ? "Monthly" : "Yearly"}
              </label>
            ))}
          </div>
        </fieldset>
        {unconfigured ? (
          <p id={noticeId} role="status" className="max-w-[65ch] text-sm leading-6 text-text">
            Billing is not configured yet.
          </p>
        ) : null}
        {namesStatus === "loading" ? <LoadingSkeleton label="Loading plans" rows={2} /> : null}
        {namesStatus === "error" ? (
          <ErrorState message={namesMessage ?? "Could not load plans."} onRetry={onRetryNames} />
        ) : null}
        {namesStatus === "ready" && names === null ? (
          <ErrorState message="Plans did not include a name." onRetry={onRetryNames} />
        ) : null}
        {names ? (
        <DataTable label="Plans">
          <DataTableHeader>
            <tr>
              <DataTableHead>Plan</DataTableHead>
              <DataTableHead>Price</DataTableHead>
              <DataTableHead>Action</DataTableHead>
            </tr>
          </DataTableHeader>
          <DataTableBody>
            {PAID_PLANS.map((plan) => {
              const offer = offerFor(billing.offers, plan, interval);
              const current = isCurrentProduct(billing, plan, interval);
              const blocked = offerUnavailable(billing, offer) || current;
              const name = names[plan];
              const describedBy = [unconfigured ? noticeId : null, actionError ? errorId : null]
                .filter((id) => id !== null)
                .join(" ");
              return (
                <PlanRow
                  key={plan}
                  name={name}
                  interval={interval}
                  offer={offer}
                  label={actionLabel(billing, plan, interval, name)}
                  pending={pending === plan}
                  pendingText={pendingLabel(billing, plan, interval, name)}
                  disabled={blocked || (pending !== null && pending !== plan)}
                  describedBy={describedBy || undefined}
                  onChoose={() => {
                    choose(plan);
                  }}
                />
              );
            })}
          </DataTableBody>
        </DataTable>
        ) : null}
      </section>
    </div>
  );
}

function PlanRow({
  name,
  interval,
  offer,
  label,
  pending,
  pendingText,
  disabled,
  describedBy,
  onChoose,
}: {
  name: string;
  interval: BillingInterval;
  offer: BillingOffer | undefined;
  label: string;
  pending: boolean;
  pendingText: string;
  disabled: boolean;
  describedBy?: string;
  onChoose: () => void;
}) {
  return (
    <DataTableRow>
      <DataTableCell className="font-medium">{name}</DataTableCell>
      <DataTableCell>
        {offer ? (
          <Price offer={offer} interval={interval} />
        ) : (
          <span className="text-text-muted">Price unavailable</span>
        )}
      </DataTableCell>
      <DataTableCell>
        <Button
          type="button"
          variant={label === "Current plan" ? "secondary" : "primary"}
          pending={pending}
          pendingLabel={pendingText}
          disabled={disabled}
          aria-describedby={describedBy}
          onClick={onChoose}
        >
          {label}
        </Button>
      </DataTableCell>
    </DataTableRow>
  );
}

function Price({ offer, interval }: { offer: BillingOffer; interval: BillingInterval }) {
  if (interval === "year") {
    return (
      <span className="flex flex-col">
        <span className="tabular-nums text-text">{formatUsd(offer.amount_cents)} a year</span>
        <span className="tabular-nums text-text-muted">{formatUsd(offer.amount_cents / 12)} a month</span>
      </span>
    );
  }
  return <span className="tabular-nums text-text">{formatUsd(offer.amount_cents)} a month</span>;
}
