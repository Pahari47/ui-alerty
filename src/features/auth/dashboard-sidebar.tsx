"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { Building2, ChevronDown, CircleUser, Menu, PanelLeftClose, PanelLeftOpen, Rocket } from "lucide-react";
import { Logo } from "@/features/brand/logo";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { DashboardNav } from "@/features/auth/dashboard-nav";
import { FeedbackComposer } from "@/features/feedback/composer";
import { LogoutButton } from "@/features/auth/logout-button";
import { Menu as AccountMenu } from "@/components/ui/menu";
import { cx } from "@/components/ui/cx";

const MOBILE_QUERY = "(max-width: 767px)";
const MONITORS_HREF = "/monitors";
const PRICING_HREF = "/pricing";
const SIDEBAR_ID = "dashboard-sidebar";
const STORAGE_KEY = "alertify-sidebar-collapsed";
const NAME_LIMIT = 22;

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

function subscribeMobile(listener: () => void) {
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener("change", listener);
  return () => {
    media.removeEventListener("change", listener);
  };
}

function readMobile(): boolean {
  return window.matchMedia(MOBILE_QUERY).matches;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? "";
  const last = parts[parts.length - 1]?.[0] ?? "";
  return `${first}${last}`.toUpperCase();
}

function displayName(name: string): string {
  if (name.length <= NAME_LIMIT) return name;
  return `${name.slice(0, NAME_LIMIT)}…`;
}

type SidebarUi = {
  open: boolean;
  setOpen: (value: boolean | ((value: boolean) => boolean)) => void;
  closeDrawer: () => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
  collapsed: boolean;
  mobile: boolean;
};

const SidebarContext = createContext<SidebarUi | null>(null);

function useSidebar(): SidebarUi {
  const value = useContext(SidebarContext);
  if (!value) {
    throw new Error("Dashboard chrome must render inside DashboardSidebarRoot.");
  }
  return value;
}

export function DashboardSidebarRoot({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const mobile = useSyncExternalStore(subscribeMobile, readMobile, () => false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const closeDrawer = useCallback(() => {
    setOpen(false);
  }, []);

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
    const narrow = window.matchMedia(MOBILE_QUERY).matches;
    if (wasOpen.current && !open && narrow) {
      toggleRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  return (
    <SidebarContext.Provider
      value={{ open, setOpen, closeDrawer, toggleRef, collapsed, mobile }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

function AccountMark({ name, pictureUrl }: { name: string; pictureUrl: string | null }) {
  const [failed, setFailed] = useState(false);
  const markClass = "size-5 shrink-0 rounded-full bg-surface-muted";

  if (pictureUrl && !failed) {
    return (
      <Image
        src={pictureUrl}
        alt=""
        width={20}
        height={20}
        unoptimized
        referrerPolicy="no-referrer"
        className={`${markClass} object-cover`}
        onError={() => {
          setFailed(true);
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex ${markClass} items-center justify-center text-xs leading-none font-medium text-text-muted`}
    >
      {initials(name)}
    </span>
  );
}

export function DashboardHeader({
  workspaceName,
  planName,
  userName,
  email,
  pictureUrl,
  documentLinks = false,
}: {
  workspaceName: string;
  planName: string;
  userName: string;
  email: string;
  pictureUrl: string | null;
  documentLinks?: boolean;
}) {
  const { open, setOpen, toggleRef } = useSidebar();
  const shownName = displayName(userName);

  return (
    <header className="sticky top-0 z-50 flex h-12 shrink-0 items-center gap-2 border-b border-border bg-surface px-4">
      <button
        ref={toggleRef}
        type="button"
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted md:hidden"
        aria-expanded={open}
        aria-controls={SIDEBAR_ID}
        aria-label={open ? "Close navigation" : "Open navigation"}
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        <Menu aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>
      {documentLinks ? (
        <a
          href={MONITORS_HREF}
          aria-label="Alerty"
          className="flex min-h-11 w-16 shrink items-center overflow-hidden rounded-md sm:w-auto sm:shrink-0"
        >
          <Logo height={28} alt="" priority />
        </a>
      ) : (
        <Link
          href="/monitors"
          aria-label="Alerty"
          className="flex min-h-11 w-16 shrink items-center overflow-hidden rounded-md sm:w-auto sm:shrink-0"
        >
          <Logo height={28} alt="" priority />
        </Link>
      )}
      <div className="ml-auto flex min-w-0 flex-1 items-center justify-end">
        {planName.trim() !== "MAX" ? (
          <a
            href={PRICING_HREF}
            aria-label="Upgrade"
            className="mr-1 inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-md border border-border text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9 sm:w-auto sm:px-2.5"
          >
            <Rocket aria-hidden="true" className="size-4 -rotate-45 text-accent" strokeWidth={1.75} />
            <span className="hidden sm:inline">Upgrade</span>
          </a>
        ) : null}
        <ThemeToggle />
        {shownName ? (
          <span
            title={userName}
            className="min-w-16 shrink truncate px-1.5 text-sm font-medium text-text"
          >
            {shownName}
          </span>
        ) : null}
        <AccountMenu
          label="Account"
          className="shrink-0"
          panelClassName="top-full right-0 mt-1 w-[260px]"
          trigger={(menuOpen) => (
            <>
              <span className="sr-only">{userName.trim() ? userName : "Account"}</span>
              <AccountMark name={userName} pictureUrl={pictureUrl} />
              <ChevronDown
                aria-hidden="true"
                className={cx(
                  "size-4 shrink-0 text-text-muted motion-safe:transition-transform motion-safe:duration-150",
                  menuOpen && "rotate-180",
                )}
                strokeWidth={1.75}
              />
            </>
          )}
        >
          <div className="px-3 py-3">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-text-muted uppercase">
              <Building2 aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
              Workspace
            </div>
            <p className="mt-2 text-sm font-medium break-words text-text">{workspaceName}</p>
            <p className="mt-1 text-xs text-text-muted">{planName}</p>
          </div>
          <div role="separator" className="border-t border-border" />
          <div className="px-3 py-3">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-text-muted uppercase">
              <CircleUser aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
              Account
            </div>
            <p className="mt-2 text-sm break-words text-text">{userName}</p>
            <p className="mt-1 text-xs break-all text-text-muted">{email}</p>
          </div>
          <div role="separator" className="border-t border-border" />
          <div className="p-1">
            <LogoutButton />
          </div>
        </AccountMenu>
      </div>
    </header>
  );
}

function DashboardMenu({ documentLinks = false }: { documentLinks?: boolean }) {
  const { open, closeDrawer, collapsed, mobile } = useSidebar();
  const collapseLabel = collapsed ? "Expand" : "Collapse";
  const asideClass = cx(
    "group/sidebar fixed top-12 left-0 z-40 flex h-[calc(100dvh-3rem)] w-60 shrink-0 flex-col border-r border-border bg-surface-muted",
    "motion-safe:transition-[transform,width] motion-safe:duration-150 motion-safe:ease-out",
    "md:sticky md:z-30 md:translate-x-0 md:visible md:self-start",
    "md:data-[collapsed=true]:w-[4.25rem]",
    open ? "visible translate-x-0" : "invisible -translate-x-full",
  );

  return (
    <>
      <button
        type="button"
        className={cx(
          "fixed top-12 right-0 bottom-0 left-0 z-30 bg-text/40 motion-safe:transition-opacity motion-safe:duration-150 md:hidden",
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
        inert={mobile && !open ? true : undefined}
        className={asideClass}
      >
        <div className="shrink-0 px-3 pt-2 md:group-data-[collapsed=true]/sidebar:hidden">
          <p className="text-xs leading-4 font-normal text-text-subtle uppercase">Workspace</p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pt-3 pb-3 md:group-data-[collapsed=true]/sidebar:overflow-visible">
          <Suspense fallback={<div className="min-h-44" aria-hidden="true" />}>
            <DashboardNav onNavigate={closeDrawer} documentLinks={documentLinks} />
          </Suspense>
        </div>
        <div className="flex shrink-0 flex-col overflow-visible">
          <div className="p-2">
            <FeedbackComposer />
          </div>
          <div className="hidden border-t border-border p-2 md:block">
            <button
              type="button"
              className="group/collapse relative flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-sm font-medium text-text-muted transition-colors duration-150 hover:bg-border hover:text-text-subtle md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-0"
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
          </div>
        </div>
      </aside>
    </>
  );
}

export function DashboardPageRow({
  showMenu,
  grow = true,
  documentLinks = false,
  children,
}: {
  showMenu: boolean;
  grow?: boolean;
  documentLinks?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cx("flex min-h-0 w-full", grow && "flex-1")}>
      <div
        hidden={showMenu ? undefined : true}
        aria-hidden={showMenu ? undefined : true}
        className={showMenu ? "contents" : undefined}
      >
        {showMenu ? <DashboardMenu documentLinks={documentLinks} /> : null}
      </div>
      {children}
    </div>
  );
}
