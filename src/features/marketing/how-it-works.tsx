import { Highlighter } from "@/components/ui/highlighter";
import { SetupTabs } from "@/features/marketing/setup-tabs";
import { cronCommand, curlCommand, nodeCommand, phpCommand, rubyCommand } from "@/features/monitors/snippets";

const PING_URL = "https://alerty.in/ping/my-job";

const STEPS = [
  {
    title: "Create a monitor",
    body: (
      <>
        Set the schedule and a <Highlighter action="underline" color="var(--brand)">grace period</Highlighter>.
        The monitor gets its own ping URL.
      </>
    ),
  },
  {
    title: "Add one line to your job",
    body: (
      <>
        POST that URL when the cron, <Highlighter action="highlight" color="var(--marker)">backup</Highlighter>,
        or script finishes.
      </>
    ),
  },
  {
    title: "Get alerted and get the recovery",
    body: (
      <>
        A late ping sends a down alert. The next ping sends the{" "}
        <Highlighter action="underline" color="var(--brand)">recovery</Highlighter>.
      </>
    ),
  },
];

function landingPython(url: string): string {
  const literal = JSON.stringify(url);
  return [
    "import urllib.request",
    "urllib.request.urlopen(",
    `    urllib.request.Request(${literal}, data=b"", method="POST"))`,
  ].join("\n");
}

function landingGo(url: string): string {
  const literal = JSON.stringify(url);
  return ["package main", 'import "net/http"', "func main() {", `    http.Post(${literal}, "", nil)`, "}"].join("\n");
}

function landingRust(url: string): string {
  const literal = JSON.stringify(url);
  return ["fn main() {", `    let _ = ureq::post(${literal}).call();`, "}"].join("\n");
}

function landingJava(url: string): string {
  const literal = JSON.stringify(url);
  return [
    `var url = new URL(${literal});`,
    "var conn = (HttpURLConnection) url.openConnection();",
    'conn.setRequestMethod("POST");',
    "conn.getResponseCode();",
  ].join("\n");
}

function landingCSharp(url: string): string {
  const literal = JSON.stringify(url);
  return ["using var client = new HttpClient();", `await client.PostAsync(${literal}, null);`].join("\n");
}

function landingSwift(url: string): string {
  const literal = JSON.stringify(url);
  return [
    `var request = URLRequest(url: URL(string: ${literal})!)`,
    'request.httpMethod = "POST"',
    "URLSession.shared.dataTask(with: request).resume()",
  ].join("\n");
}

export function HowItWorks() {
  const cron = cronCommand({ type: "cron", expression: "0 6 * * *", timezone: "UTC" }, PING_URL);

  return (
    <section id="how-it-works" aria-label="How it works" className="scroll-mt-24">
      <div className="mx-auto w-full max-w-6xl px-4 pt-16 pb-2 sm:px-6 lg:pt-20 lg:pb-3">
        <ol className="grid gap-8 sm:grid-cols-3 sm:gap-6">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <div className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3">
                <span className="pt-0.5 text-sm font-semibold text-accent tabular-nums">{index + 1}</span>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-text">{step.title}</h3>
                  <p className="mt-1 text-base leading-7 text-text-muted">{step.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-12">
          <SetupTabs
            snippets={[
              { id: "curl", label: "curl", code: curlCommand(PING_URL) },
              { id: "node", label: "Node", code: nodeCommand(PING_URL) },
              { id: "python", label: "Python", code: landingPython(PING_URL) },
              { id: "ruby", label: "Ruby", code: rubyCommand(PING_URL) },
              { id: "php", label: "PHP", code: phpCommand(PING_URL) },
              { id: "go", label: "Go", code: landingGo(PING_URL) },
              { id: "rust", label: "Rust", code: landingRust(PING_URL) },
              { id: "java", label: "Java", code: landingJava(PING_URL) },
              { id: "csharp", label: "C#", code: landingCSharp(PING_URL) },
              { id: "swift", label: "Swift", code: landingSwift(PING_URL) },
              { id: "cron", label: "cron", code: cron.command },
            ]}
          />
        </div>
      </div>
    </section>
  );
}
