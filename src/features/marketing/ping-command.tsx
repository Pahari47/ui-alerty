const PING_COMMAND = "curl -fsS -X POST 'https://ping.alerty.in/my-job'";

export function PingCommand() {
  return (
    <pre className="mt-4 max-w-full overflow-x-auto rounded-lg border border-border bg-surface px-3 py-2 font-mono text-[13px] leading-6 whitespace-pre-wrap text-text">
      <code>{PING_COMMAND}</code>
    </pre>
  );
}
