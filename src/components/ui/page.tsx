import { useId, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export const pageClass =
  "mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx(pageClass, className)}>{children}</div>;
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  const titleId = useId();

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow}
        <h1 id={titleId} className="text-page font-semibold tracking-tight break-words text-text">
          {title}
        </h1>
        {description ? (
          <p className="max-w-[65ch] text-sm leading-6 text-text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function SectionHeader({
  id,
  title,
  description,
  descriptionId,
  actions,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  descriptionId?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h2 id={id} className="text-xl font-semibold text-text">
          {title}
        </h2>
        {description ? (
          <p id={descriptionId} className="mt-1 max-w-[65ch] text-sm leading-6 text-text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
