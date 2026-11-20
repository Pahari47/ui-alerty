import { isValidElement, type ReactNode } from "react";
import Link from "next/link";
import type { MDXComponents } from "mdx/types";
import { CodeBlock } from "@/components/ui/code-block";
import { DocsSnippet, ExitStatusPointer } from "@/features/docs/docs-snippet";
import { headingId } from "@/features/docs/heading";

const linkClass =
  "text-accent underline decoration-1 underline-offset-[3px] transition-colors duration-150 hover:text-accent-hover";

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function DocsH2({ children }: { children?: ReactNode }) {
  const id = headingId(textOf(children));
  return (
    <h2 id={id} className="scroll-mt-24 text-xl font-semibold leading-snug text-text">
      {children}
    </h2>
  );
}

function DocsH3({ children }: { children?: ReactNode }) {
  const id = headingId(textOf(children));
  return (
    <h3 id={id} className="scroll-mt-24 text-base font-semibold leading-snug text-text">
      {children}
    </h3>
  );
}

function DocsP({ children }: { children?: ReactNode }) {
  return <p className="text-base leading-7 text-text">{children}</p>;
}

function DocsUl({ children }: { children?: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5 text-base leading-7 text-text">{children}</ul>;
}

function DocsOl({ children }: { children?: ReactNode }) {
  return (
    <ol className="flex list-decimal flex-col gap-2 pl-5 text-base leading-7 text-text">{children}</ol>
  );
}

function DocsA({ href, children }: { href?: string; children?: ReactNode }) {
  if (href?.startsWith("/")) {
    return (
      <Link href={href} className={linkClass}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={linkClass}>
      {children}
    </a>
  );
}

function DocsCode({ className, children }: { className?: string; children?: ReactNode }) {
  if (className?.includes("language-")) {
    return <code className={className}>{children}</code>;
  }
  return (
    <code className="rounded-sm bg-surface px-1 py-0.5 font-mono text-[0.875em] text-text">{children}</code>
  );
}

const LANGUAGE_LABELS: Record<string, string> = {
  bash: "Shell",
  sh: "Shell",
  shell: "Shell",
  python: "Python",
  py: "Python",
  ruby: "Ruby",
  rb: "Ruby",
  php: "PHP",
  go: "Go",
  javascript: "Node",
  js: "Node",
  node: "Node",
  powershell: "PowerShell",
  ps1: "PowerShell",
  cron: "cron",
  cpp: "Arduino",
  arduino: "Arduino",
  ino: "Arduino",
  json: "JSON",
  http: "HTTP",
  text: "Text",
};

function DocsPre({ children }: { children?: ReactNode }) {
  const element = isValidElement<{ className?: string; children?: ReactNode }>(children)
    ? children
    : null;
  const className = element?.props.className ?? "";
  const language = /language-([\w#+-]+)/.exec(className)?.[1] ?? "text";
  const code = textOf(element ? element.props.children : children).replace(/\n$/, "");
  return (
    <div className="my-1 min-w-0">
      <CodeBlock label={LANGUAGE_LABELS[language] ?? language} code={code} surface="docs" />
    </div>
  );
}

function DocsStrong({ children }: { children?: ReactNode }) {
  return <strong className="font-semibold">{children}</strong>;
}

export const docsMdxComponents = {
  h2: DocsH2,
  h3: DocsH3,
  p: DocsP,
  ul: DocsUl,
  ol: DocsOl,
  li: ({ children }: { children?: ReactNode }) => <li>{children}</li>,
  a: DocsA,
  code: DocsCode,
  pre: DocsPre,
  strong: DocsStrong,
  DocsSnippet,
  ExitStatusPointer,
} satisfies MDXComponents;
