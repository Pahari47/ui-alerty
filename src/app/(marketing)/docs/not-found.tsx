import Link from "next/link";

export default function DocsNotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-page font-semibold text-text">Page not found</h1>
      <p className="mt-3 max-w-[70ch] text-base leading-7 text-text">This page is not in the handbook.</p>
      <p className="mt-6">
        <Link
          href="/docs"
          className="text-base text-accent underline decoration-1 underline-offset-[3px] transition-colors duration-150 hover:text-accent-hover"
        >
          Overview
        </Link>
      </p>
    </div>
  );
}
