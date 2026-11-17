"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { DashboardNav } from "@/features/auth/dashboard-nav";
import { LogoutButton } from "@/features/auth/logout-button";
import { Menu as AccountMenu } from "@/components/ui/menu";
import { cx } from "@/components/ui/cx";

const MOBILE_QUERY = "(max-width: 767px)";
const SIDEBAR_ID = "dashboard-sidebar";
const STORAGE_KEY = "alertify-sidebar-collapsed";

const collapseListeners = new Set<() => void>();

function subscribeCollapsed(listener: () => void) {
  collapseListeners.add(listener);
  return () => {
    collapseListeners.delete(listener);
  };
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeCollapsed(value: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    // The toggle still applies for this visit when storage is blocked.
  }
  for (const listener of collapseListeners) listener();
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? "";
  const last = parts[parts.length - 1]?.[0] ?? "";
  return `${first}${last}`.toUpperCase();
}

export function DashboardSidebar({
  workspaceName,
  userName,
  email,
}: {
  workspaceName: string;
  userName: string;
  email: string;
}) {
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const collapseLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia(MOBILE_QUERY);
    const previous = document.body.style.overflow;

    function sync() {
      document.body.style.overflow = media.matches ? "hidden" : previous;
    }

    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    const mobile = window.matchMedia(MOBILE_QUERY).matches;
    if (wasOpen.current && !open && mobile) {
      toggleRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  const closeDrawer = useCallback(() => {
    setOpen(false);
  }, []);

  const asideClass = cx(
    "group/sidebar fixed top-0 left-0 z-50 flex h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface-muted",
    "motion-safe:transition-[transform,width] motion-safe:duration-200 motion-safe:ease-out",
    "md:sticky md:top-0 md:z-30 md:h-screen md:translate-x-0 md:visible md:self-start",
    "md:data-[collapsed=true]:w-[4.25rem]",
    open ? "visible translate-x-0" : "invisible -translate-x-full",
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface px-2 md:hidden">
        <button
          ref={toggleRef}
          type="button"
          className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-text transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted"
          aria-expanded={open}
          aria-controls={SIDEBAR_ID}
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => {
            setOpen((value) => !value);
          }}
        >
          <Menu aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </button>
        <Link href="/monitors" className="text-sm font-semibold tracking-tight text-text">
          Alertify
        </Link>
      </div>

      <button
        type="button"
        className={cx(
          "fixed inset-0 z-40 bg-text/40 motion-safe:transition-opacity motion-safe:duration-150 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-label="Close navigation"
        aria-hidden={open ? undefined : true}
        tabIndex={open ? 0 : -1}
        onClick={closeDrawer}
      />

      <aside
        id={SIDEBAR_ID}
        aria-label="Dashboard menu"
        data-collapsed={collapsed ? "true" : "false"}
        className={asideClass}
      >
        <div className="shrink-0 px-3 pt-5 md:group-data-[collapsed=true]/sidebar:px-2">
          <Link
            href="/monitors"
            aria-label="Alertify"
            className="flex h-8 items-center px-2 text-sm font-semibold tracking-tight text-text md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-0"
          >
            <span className="md:group-data-[collapsed=true]/sidebar:hidden">Alertify</span>
            <span
              aria-hidden="true"
              className="hidden text-sm font-semibold md:group-data-[collapsed=true]/sidebar:inline"
            >
              A
            </span>
          </Link>
          <div className="mt-5 px-2 md:group-data-[collapsed=true]/sidebar:hidden">
            <p className="text-xs font-medium tracking-wide text-text-muted uppercase">Workspace</p>
            <p className="mt-1 truncate text-sm font-medium text-text" title={workspaceName}>
              {workspaceName}
            </p>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pt-4 pb-3">
          <Suspense fallback={<div className="min-h-44" aria-hidden="true" />}>
            <DashboardNav onNavigate={closeDrawer} />
          </Suspense>
        </div>
        <div className="shrink-0 border-t border-border p-2">
          <button
            type="button"
            className="group/collapse relative hidden min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-sm font-medium text-text-muted transition-colors duration-150 hover:bg-surface hover:text-text md:flex md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-0"
            aria-pressed={collapsed}
            onClick={() => writeCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
            )}
            <span className="md:group-data-[collapsed=true]/sidebar:sr-only">{collapseLabel}</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-full z-50 ml-2 hidden -translate-y-1/2 rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium whitespace-nowrap text-text opacity-0 shadow-md transition-opacity duration-150 md:group-data-[collapsed=true]/sidebar:block md:group-hover/collapse:opacity-100 md:group-focus-visible/collapse:opacity-100"
            >
              {collapseLabel}
            </span>
          </button>
          <AccountMenu
            label="Account"
            className="mt-1"
            panelClassName="bottom-full left-0 mb-2 md:group-data-[collapsed=true]/sidebar:bottom-0 md:group-data-[collapsed=true]/sidebar:left-full md:group-data-[collapsed=true]/sidebar:mb-0 md:group-data-[collapsed=true]/sidebar:ml-2"
            trigger={
              <>
                <span className="sr-only">Account menu for </span>
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-text text-xs font-semibold text-surface"
                >
                  {initials(userName)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-text md:group-data-[collapsed=true]/sidebar:sr-only">
                  {userName}
                </span>
              </>
            }
          >
            <p className="px-3 py-2 text-xs leading-5 break-all text-text-muted">{email}</p>
            <LogoutButton />
          </AccountMenu>
        </div>
      </aside>
    </>
  );
}
