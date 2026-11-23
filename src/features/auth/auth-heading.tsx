import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/features/brand/logo";

export function AuthHeading({
  title,
  titleId,
  lede,
  mark = true,
}: {
  title: string;
  titleId: string;
  lede?: ReactNode;
  mark?: boolean;
}) {
  return (
    <>
      {mark ? (
        <Link href="/" prefetch={false} className="inline-flex min-h-11 w-fit items-center">
          <Logo height={36} priority />
        </Link>
      ) : null}
      <h1
        id={titleId}
        className={mark ? "mt-3 text-page font-semibold text-text" : "text-page font-semibold text-text"}
      >
        {title}
      </h1>
      {lede ? <p className="mt-2 text-base leading-6 text-text-muted">{lede}</p> : null}
    </>
  );
}
