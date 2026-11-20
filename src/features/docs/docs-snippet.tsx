import Link from "next/link";
import { CodeBlock } from "@/components/ui/code-block";
import {
  cronCommand,
  curlCommand,
  endpointCommand,
  goCommand,
  nodeCommand,
  phpCommand,
  powershellCommand,
  pythonCommand,
  rubyCommand,
  shellCommand,
  shellWithStartCommand,
} from "@/features/monitors/snippets";

const DOCS_PING_URL = "https://ping.alerty.in/your-token";

const KINDS = [
  "shell",
  "shell-start",
  "curl",
  "python",
  "ruby",
  "php",
  "go",
  "node",
  "powershell",
  "cron",
  "start",
  "fail",
  "log",
] as const;

type DocsSnippetKind = (typeof KINDS)[number];

const PATHS = ["", "/start", "/fail", "/log", "/0", "/1"] as const;

type DocsSnippetPath = (typeof PATHS)[number];

function isKind(value: string): value is DocsSnippetKind {
  return (KINDS as readonly string[]).includes(value);
}

function isPath(value: string): value is DocsSnippetPath {
  return (PATHS as readonly string[]).includes(value);
}

function sample(kind: DocsSnippetKind): { label: string; code: string } {
  switch (kind) {
    case "shell":
      return { label: "Shell", code: shellCommand(DOCS_PING_URL) };
    case "shell-start":
      return { label: "Shell with start", code: shellWithStartCommand(DOCS_PING_URL) };
    case "curl":
      return { label: "curl", code: curlCommand(DOCS_PING_URL) };
    case "python":
      return { label: "Python", code: pythonCommand(DOCS_PING_URL) };
    case "ruby":
      return { label: "Ruby", code: rubyCommand(DOCS_PING_URL) };
    case "php":
      return { label: "PHP", code: phpCommand(DOCS_PING_URL) };
    case "go":
      return { label: "Go", code: goCommand(DOCS_PING_URL) };
    case "node":
      return { label: "Node", code: nodeCommand(DOCS_PING_URL) };
    case "powershell":
      return { label: "PowerShell", code: powershellCommand(DOCS_PING_URL) };
    case "cron": {
      const result = cronCommand(
        { type: "cron", expression: "0 6 * * *", timezone: "UTC" },
        DOCS_PING_URL,
      );
      if (!result.expressible) {
        throw new Error("The handbook cron sample must be a five-field expression.");
      }
      return { label: "cron", code: result.command };
    }
    case "start":
      return { label: "Start", code: endpointCommand(DOCS_PING_URL, "/start") };
    case "fail":
      return { label: "Fail", code: endpointCommand(DOCS_PING_URL, "/fail") };
    case "log":
      return { label: "Log", code: endpointCommand(DOCS_PING_URL, "/log") };
  }
}

function sampleAt(kind: DocsSnippetKind, path: DocsSnippetPath): { label: string; code: string } {
  const url = `${DOCS_PING_URL}${path}`;
  switch (kind) {
    case "shell":
      return { label: "Shell", code: shellCommand(url) };
    case "shell-start":
      return { label: "Shell with start", code: shellWithStartCommand(url) };
    case "curl":
      return { label: "curl", code: curlCommand(url) };
    case "python":
      return { label: "Python", code: pythonCommand(url) };
    case "ruby":
      return { label: "Ruby", code: rubyCommand(url) };
    case "php":
      return { label: "PHP", code: phpCommand(url) };
    case "go":
      return { label: "Go", code: goCommand(url) };
    case "node":
      return { label: "Node", code: nodeCommand(url) };
    case "powershell":
      return { label: "PowerShell", code: powershellCommand(url) };
    case "cron": {
      const result = cronCommand(
        { type: "cron", expression: "0 6 * * *", timezone: "UTC" },
        url,
      );
      if (!result.expressible) {
        throw new Error("The handbook cron sample must be a five-field expression.");
      }
      return { label: "cron", code: result.command };
    }
    case "start":
    case "fail":
    case "log":
      if (path === "/start" || path === "/fail" || path === "/log") {
        const label = path === "/start" ? "Start" : path === "/fail" ? "Fail" : "Log";
        return { label, code: endpointCommand(DOCS_PING_URL, path) };
      }
      throw new Error(`Handbook snippet ${kind} does not take path ${JSON.stringify(path)}.`);
  }
}

export function DocsSnippet({ kind, path }: { kind: string; path?: string }) {
  if (!isKind(kind)) {
    throw new Error(`Unknown handbook snippet: ${kind}`);
  }
  if (path !== undefined && !isPath(path)) {
    throw new Error(`Unknown handbook snippet path: ${path}`);
  }
  const built = path === undefined ? sample(kind) : sampleAt(kind, path);
  return <CodeBlock label={built.label} code={built.code} surface="docs" />;
}

export function ExitStatusPointer() {
  const linkClass =
    "text-accent underline decoration-1 underline-offset-[3px] transition-colors duration-150 hover:text-accent-hover";
  return (
    <p className="text-base leading-7 text-text">
      A script that should report its exit status uses{" "}
      <Link href="/docs/pinging-api#start" className={linkClass}>
        start
      </Link>
      ,{" "}
      <Link href="/docs/pinging-api#fail" className={linkClass}>
        fail
      </Link>
      , or an{" "}
      <Link href="/docs/pinging-api#exit-code" className={linkClass}>
        exit code
      </Link>
      .
    </p>
  );
}
