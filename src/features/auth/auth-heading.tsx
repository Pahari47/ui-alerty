import Link from "next/link";
import { Logo } from "@/features/brand/logo";

export function AuthHeading({
  title,
  titleId,
  lede,
}: {
  title: string;
  titleId: string;
  lede?: string;
}) {
  return (
    <>
      <Link href="/" className="inline-flex min-h-11 w-fit items-center">
        <Logo height={36} priority />
      </Link>
      <h1 id={titleId} className="mt-3 text-page font-semibold text-text">
        {title}
      </h1>
      {lede ? <p className="mt-2 text-base leading-6 text-text-muted">{lede}</p> : null}
    </>
  );
}
