import { heading, type DocsHeading } from "@/features/docs/heading";

export type { DocsHeading };

export type DocsPage = {
  slug: string;
  title: string;
  description: string;
  headings?: DocsHeading[];
};

export type DocsGroup = {
  title: string;
  pages: DocsPage[];
};

export const docsNav: DocsGroup[] = [
  {
    title: "Introduction",
    pages: [
      {
        slug: "",
        title: "Overview",
        description: "A job pings a URL, and silence on that URL becomes an alert.",
      },
      {
        slug: "concepts",
        title: "Concepts",
        description: "The names this handbook uses, and what each one does.",
      },
    ],
  },
  {
    title: "Monitors",
    pages: [
      {
        slug: "configuring-monitors",
        title: "Configuring monitors",
        description: "Create a monitor, set when it must check in, and pause, clone, or move it.",
      },
      {
        slug: "slugs",
        title: "Slugs",
        description: "A slug is the name of a monitor on a workspace ping URL.",
      },
      {
        slug: "keyword-filtering",
        title: "Keyword filtering",
        description: "A POST to the success URL can be classified by words in the body.",
      },
      {
        slug: "only-post",
        title: "Only POST",
        description: "Only POST records a ping, so a preview does not check the job in.",
      },
    ],
  },
  {
    title: "Pinging",
    pages: [
      {
        slug: "pinging-api",
        title: "Pinging API",
        description: "The HTTP check-in: URLs, methods, run ids, bodies, and responses.",
        headings: [
          heading("Follow this once"),
          heading("Methods"),
          heading("Success URL"),
          heading("Start"),
          heading("Fail"),
          heading("Exit code"),
          heading("POST body"),
          heading("Run id"),
          heading("Slug URL"),
          heading("Create on first ping"),
          heading("Only POST"),
          heading("Keyword filtering"),
          heading("Rate limit"),
          heading("What a ping changes"),
          heading("Responses"),
        ],
      },
    ],
  },
  {
    title: "Examples",
    pages: [
      {
        slug: "shell",
        title: "Shell",
        description: "Check in from a shell script after a command finishes.",
      },
      {
        slug: "shell-with-start",
        title: "Shell with start",
        description: "Mark a job started, run it, then post its exit code.",
      },
      {
        slug: "curl",
        title: "curl",
        description: "Check in with one curl command.",
      },
      {
        slug: "cron",
        title: "cron",
        description: "Run a command on a five-field schedule and post its exit code.",
      },
      {
        slug: "python",
        title: "Python",
        description: "Check in from a Python script with the standard library.",
      },
      {
        slug: "ruby",
        title: "Ruby",
        description: "Check in from a Ruby script.",
      },
      {
        slug: "php",
        title: "PHP",
        description: "Check in from a PHP script.",
      },
      {
        slug: "go",
        title: "Go",
        description: "Check in from a Go program.",
      },
      {
        slug: "node",
        title: "Node",
        description: "Check in from a Node script.",
      },
      {
        slug: "powershell",
        title: "PowerShell",
        description: "Check in from PowerShell.",
      },
      {
        slug: "arduino",
        title: "Arduino",
        description: "Check in from a board with an HTTP POST.",
      },
    ],
  },
  {
    title: "Notifications",
    pages: [
      {
        slug: "alerts",
        title: "Alerts",
        description: "A down monitor sends one alert, and a recovery sends one more.",
      },
      {
        slug: "email",
        title: "Email",
        description: "Email sends the alert through the process mail settings.",
      },
      {
        slug: "slack",
        title: "Slack",
        description: "Connect Slack from the dashboard and Alerty posts the alert text.",
      },
      {
        slug: "discord",
        title: "Discord",
        description: "Connect the Alerty bot from the dashboard and pick a channel.",
      },
      {
        slug: "telegram",
        title: "Telegram",
        description: "Invite the bot, send /start, and finish the link in the dashboard.",
      },
      {
        slug: "webhook",
        title: "Webhook",
        description: "A webhook receives the alert as JSON.",
      },
      {
        slug: "ntfy",
        title: "ntfy",
        description: "ntfy publishes the alert to a topic you name.",
      },
      {
        slug: "pagerduty",
        title: "PagerDuty",
        description: "PagerDuty opens one incident for a down monitor and resolves it on recovery.",
      },
      {
        slug: "microsoft-teams",
        title: "Microsoft Teams",
        description: "Teams receives the alert text in an Adaptive Card.",
      },
      {
        slug: "apprise",
        title: "Apprise",
        description: "One Apprise URL delivers the alert, including to services without their own channel.",
      },
      {
        slug: "reports",
        title: "Reports",
        description: "The owner can receive a periodic summary and a reminder while monitors stay down.",
      },
    ],
  },
  {
    title: "Account",
    pages: [
      {
        slug: "projects",
        title: "Projects",
        description: "A project groups monitors. A new account starts with Default.",
      },
      {
        slug: "badges",
        title: "Badges",
        description: "A badge is a public status image or JSON document for a monitor, project, or tag.",
      },
      {
        slug: "api-keys",
        title: "API keys",
        description: "An API key calls the management API. The raw key is shown once.",
      },
      {
        slug: "management-api",
        title: "Management API",
        description: "The /v1 routes a session or an API key can call.",
        headings: [
          heading("Call it"),
          heading("Authentication"),
          heading("Errors"),
          heading("Workspace"),
          heading("Ping key"),
          heading("Projects"),
          heading("Monitors"),
          heading("Pause and resume"),
          heading("Pings and incidents"),
          heading("Channels"),
          heading("Channel groups"),
          heading("API keys"),
          heading("Badges"),
          heading("Session routes"),
        ],
      },
    ],
  },
];

export function allDocsPages(): DocsPage[] {
  return docsNav.flatMap((group) => group.pages);
}

export function docsHref(slug: string): string {
  return slug ? `/docs/${slug}` : "/docs";
}

export function pageFromParams(slug: string[] | undefined): DocsPage | undefined {
  if (slug && slug.length > 1) return undefined;
  const key = !slug || slug.length === 0 ? "" : slug[0];
  return allDocsPages().find((page) => page.slug === key);
}

export function docsStaticParams(): { slug: string[] }[] {
  return allDocsPages().map((page) => ({ slug: page.slug ? [page.slug] : [] }));
}
