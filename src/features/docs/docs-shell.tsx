"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cx } from "@/components/ui/cx";
import { docsHref, docsNav, type DocsHeading, type DocsPage } from "@/features/docs/manifest";

const INTRODUCTION = "Introduction";

const serverOpen = new Map<string, ReadonlySet<string>>();
const listeners = new Set<() => void>();
let clientGroups: ReadonlySet<string> | null = null;
let lastSlug: string | null = null;

function groupTitleForSlug(slug: string): string {
  for (const group of docsNav) {
    if (group.pages.some((item) => item.slug === slug)) return group.title;
  }
  return INTRODUCTION;
}

function defaultOpen(group: string): ReadonlySet<string> {
  const cached = serverOpen.get(group);
  if (cached) return cached;
  const next = new Set<string>([INTRODUCTION]);
  next.add(group);
  serverOpen.set(group, next);
  return next;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getClientGroups(): ReadonlySet<string> | null {
  return clientGroups;
}

function getServerGroups(): null {
  return null;
}

function publish(next: ReadonlySet<string>) {
  clientGroups = next;
  for (const listener of listeners) listener();
}

function ensureOpen(group: string, slug: string) {
  const pageChanged = lastSlug !== slug;
  if (clientGroups === null) {
    lastSlug = slug;
    publish(new Set(defaultOpen(group)));
    return;
  }
  lastSlug = slug;
  if (!pageChanged || clientGroups.has(group)) return;
  const next = new Set(clientGroups);
  next.add(group);
  publish(next);
}

function toggleOpen(title: string) {
  const next = new Set(clientGroups ?? defaultOpen(INTRODUCTION));
  if (next.has(title)) next.delete(title);
  else next.add(title);
  publish(next);
}

function useHandbookGroups(slug: string): ReadonlySet<string> {
  const group = groupTitleForSlug(slug);
  const stored = useSyncExternalStore(subscribe, getClientGroups, getServerGroups);
  useLayoutEffect(() => {
    ensureOpen(group, slug);
  }, [group, slug]);
  return stored ?? defaultOpen(group);
}

function headingsFromArticle(article: HTMLElement): DocsHeading[] {
  const seen = new Set<string>();
  const items: DocsHeading[] = [];
  for (const node of article.querySelectorAll("h2[id]")) {
    if (!(node instanceof HTMLElement) || seen.has(node.id)) continue;
    seen.add(node.id);
    const title = (node.textContent ?? "").replace(/\s+/g, " ").trim();
    items.push({ id: node.id, title: title || node.id });
  }
  return items;
}

function sameHeadings(left: readonly DocsHeading[], right: readonly DocsHeading[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((item, index) => item.id === right[index]?.id && item.title === right[index]?.title);
}

function activeHeadingId(article: HTMLElement): string | null {
  const nodes = article.querySelectorAll("h2[id]");
  if (nodes.length === 0) return null;
  const line = window.innerHeight * 0.2;
  let active = nodes[0]?.id ?? null;
  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.getBoundingClientRect().top <= line) active = node.id;
  }
  return active;
}

function scrollWithin(scroller: HTMLElement, link: HTMLElement) {
  if (link.closest("[hidden]")) return;
  const linkRect = link.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  let top: number | null = null;
  if (linkRect.top < scrollerRect.top - 1) {
    top = scroller.scrollTop - (scrollerRect.top - linkRect.top);
  } else if (linkRect.bottom > scrollerRect.bottom + 1) {
    top = scroller.scrollTop + (linkRect.bottom - scrollerRect.bottom);
  }
  if (top === null) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  scroller.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
}

export function DocsFallback() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="h-11 rounded-md bg-surface md:hidden" />
      <div className="md:grid md:grid-cols-[13.5rem_minmax(0,1fr)] md:gap-8">
        <div className="hidden flex-col gap-2 md:flex" aria-hidden="true">
          <div className="h-11 rounded-md bg-surface" />
          <div className="mt-4 h-3 w-20 rounded-sm bg-surface" />
          <div className="h-8 rounded-md bg-surface" />
          <div className="h-8 rounded-md bg-surface" />
          <div className="mt-4 h-3 w-20 rounded-sm bg-surface" />
          <div className="h-8 rounded-md bg-surface" />
          <div className="h-8 rounded-md bg-surface" />
        </div>
        <div className="max-w-[70ch]" aria-hidden="true">
          <div className="h-8 w-48 rounded-md bg-surface" />
          <div className="mt-4 h-4 w-full rounded-sm bg-surface" />
          <div className="mt-2 h-4 w-4/5 rounded-sm bg-surface" />
          <div className="mt-8 h-4 w-full rounded-sm bg-surface" />
          <div className="mt-2 h-4 w-11/12 rounded-sm bg-surface" />
          <div className="mt-2 h-4 w-3/4 rounded-sm bg-surface" />
        </div>
      </div>
    </div>
  );
}

function DocsToc({
  headings,
  activeId,
  className,
}: {
  headings: DocsHeading[];
  activeId: string | null;
  className?: string;
}) {
  return (
    <nav aria-label="On this page" className={className}>
      <p className="text-xs font-medium tracking-wide text-text-muted uppercase">On this page</p>
      <ul className="mt-2">
        {headings.map((item) => {
          const current = item.id === activeId;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={current ? "location" : undefined}
                className={cx(
                  "relative flex min-h-7 items-center py-0.5 pl-3 text-sm transition-colors duration-150",
                  current ? "text-brand-text" : "text-text-muted hover:text-text",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "absolute top-1 bottom-1 left-0 w-0.5 rounded-full bg-accent transition-opacity duration-150",
                    current ? "opacity-100" : "opacity-0",
                  )}
                />
                {item.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function DocsShell({ page, children }: { page: DocsPage; children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const openGroups = useHandbookGroups(page.slug);
  const listId = useId();
  const filterId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const currentRef = useRef<HTMLAnchorElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const [live, setLive] = useState<{ slug: string; headings: DocsHeading[] } | null>(null);
  const [active, setActive] = useState<{ slug: string; id: string | null } | null>(null);
  const trimmed = query.trim();
  const filtering = trimmed.length > 0;
  const needle = trimmed.toLowerCase();
  const groups = docsNav
    .map((group) => ({
      ...group,
      pages: filtering
        ? group.pages.filter((item) => item.title.toLowerCase().includes(needle))
        : group.pages,
    }))
    .filter((group) => group.pages.length > 0);
  const headings = live?.slug === page.slug ? live.headings : (page.headings ?? []);
  const activeId = active?.slug === page.slug ? active.id : null;
  const headingKey = headings.map((item) => item.id).join("|");

  const readArticle = useCallback(() => {
    const article = articleRef.current;
    if (!article) return;
    const next = headingsFromArticle(article);
    setLive((prev) => {
      if (prev?.slug === page.slug && sameHeadings(prev.headings, next)) return prev;
      return { slug: page.slug, headings: next };
    });
    const id = activeHeadingId(article);
    setActive((prev) => (prev?.slug === page.slug && prev.id === id ? prev : { slug: page.slug, id }));
  }, [page.slug]);

  useLayoutEffect(() => {
    const article = articleRef.current;
    if (!article) return;
    readArticle();
    const observer = new MutationObserver(readArticle);
    observer.observe(article, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [readArticle]);

  useEffect(() => {
    const article = articleRef.current;
    if (!article) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const id = activeHeadingId(article);
      setActive((prev) => (prev?.slug === page.slug && prev.id === id ? prev : { slug: page.slug, id }));
    };
    const onScroll = () => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [page.slug, headingKey]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const link = currentRef.current;
    const scroller = scrollerRef.current;
    if (!link || !scroller) return;
    scrollWithin(scroller, link);
  }, [page.slug]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !activeId) return;
    const link = scroller.querySelector<HTMLElement>(`[data-docs-heading="${CSS.escape(activeId)}"]`);
    if (!link) return;
    scrollWithin(scroller, link);
  }, [activeId, page.slug, headingKey]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 md:py-8">
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md border border-border bg-bg px-3 text-left text-sm font-medium text-text md:hidden"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="min-w-0 truncate">{page.title}</span>
        <span className="shrink-0 text-text-muted">{open ? "Close" : "Pages"}</span>
      </button>
      <div className="md:grid md:grid-cols-[13.5rem_minmax(0,1fr)] md:items-start md:gap-8 xl:grid-cols-[13.5rem_minmax(0,1fr)_11.5rem]">
        <nav
          id={listId}
          aria-label="Handbook"
          className={cx(
            "md:sticky md:top-16 md:flex md:max-h-[calc(100dvh-4.5rem)] md:flex-col md:border-r md:border-border md:pr-4",
            open ? "mt-3 flex max-h-[min(32rem,70dvh)] flex-col border-b border-border pb-4 md:mt-0 md:max-h-[calc(100dvh-4.5rem)] md:border-b-0 md:pb-0" : "hidden md:flex",
          )}
        >
          <div className="shrink-0 pb-3">
            <label htmlFor={filterId} className="sr-only">
              Filter titles
            </label>
            <Input
              ref={inputRef}
              id={filterId}
              type="search"
              value={query}
              placeholder="Filter titles"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="sm:min-h-11"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto">
            {groups.length === 0 ? (
              <p role="status" className="text-sm leading-6 text-text">
                No pages match &quot;{trimmed}&quot;.
              </p>
            ) : (
              groups.map((group) => {
                const expanded = filtering || openGroups.has(group.title);
                const panelId = `${listId}-${group.title.replace(/\s+/g, "-").toLowerCase()}`;
                return (
                  <div key={group.title} className="pb-1">
                    <button
                      type="button"
                      className="flex min-h-11 w-full items-center gap-1 rounded-md py-0 pr-2 pl-1 text-left text-xs font-medium tracking-wide text-text-muted uppercase transition-colors duration-150 hover:text-text md:h-8 md:min-h-8"
                      aria-expanded={expanded}
                      aria-controls={panelId}
                      onClick={() => {
                        if (filtering) return;
                        toggleOpen(group.title);
                      }}
                    >
                      <ChevronRight
                        aria-hidden="true"
                        className={cx(
                          "size-3.5 shrink-0 transition-transform duration-150 motion-reduce:transition-none",
                          expanded && "rotate-90",
                        )}
                      />
                      {group.title}
                    </button>
                    <ul id={panelId} hidden={!expanded}>
                      {group.pages.map((item) => {
                        const current = item.slug === page.slug;
                        return (
                          <li key={item.slug || "overview"}>
                            <Link
                              href={docsHref(item.slug)}
                              ref={current ? currentRef : undefined}
                              aria-current={current ? "page" : undefined}
                              className={cx(
                                "relative flex min-h-7 items-center rounded-md py-0.5 pr-2 pl-3 text-sm font-medium transition-colors duration-150",
                                current ? "text-brand-text" : "text-text-muted hover:text-text",
                              )}
                              onClick={() => setOpen(false)}
                            >
                              <span
                                aria-hidden="true"
                                className={cx(
                                  "absolute top-1 bottom-1 left-0 w-0.5 rounded-full bg-accent transition-opacity duration-150",
                                  current ? "opacity-100" : "opacity-0",
                                )}
                              />
                              {item.title}
                            </Link>
                            {current && headings.length > 0 ? (
                              <ul>
                                {headings.map((heading) => {
                                  const here = heading.id === activeId;
                                  return (
                                    <li key={heading.id}>
                                      <a
                                        href={`#${heading.id}`}
                                        data-docs-heading={heading.id}
                                        aria-current={here ? "location" : undefined}
                                        className={cx(
                                          "relative flex min-h-6 items-center rounded-md py-0.5 pr-2 pl-6 text-[13px] leading-4 transition-colors duration-150",
                                          here ? "text-brand-text" : "text-text-muted hover:text-text",
                                        )}
                                        onClick={() => setOpen(false)}
                                      >
                                        <span
                                          aria-hidden="true"
                                          className={cx(
                                            "absolute top-1 bottom-1 left-3 w-0.5 rounded-full bg-accent transition-opacity duration-150",
                                            here ? "opacity-100" : "opacity-0",
                                          )}
                                        />
                                        {heading.title}
                                      </a>
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        </nav>
        <article ref={articleRef} className="min-w-0 max-w-[70ch]">
          <header>
            <h1 className="text-page font-semibold text-text">{page.title}</h1>
            <p className="mt-3 text-base leading-7 text-text">{page.description}</p>
          </header>
          {headings.length > 0 ? (
            <DocsToc headings={headings} activeId={activeId} className="mt-8 xl:hidden" />
          ) : null}
          <div className="mt-8 flex flex-col gap-4 [&_h2]:mt-6 [&_h3]:mt-2">{children}</div>
        </article>
        {headings.length > 0 ? (
          <DocsToc
            headings={headings}
            activeId={activeId}
            className="sticky top-16 hidden max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-l border-border pl-4 xl:block"
          />
        ) : null}
      </div>
    </div>
  );
}
