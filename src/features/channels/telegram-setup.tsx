"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import { getTelegramBot } from "@/features/channels/api";
import { loginHrefFromLocation } from "@/features/auth/return-path";
import { ApiError, isAbortError } from "@/lib/api";
import { messageOf } from "@/lib/use-client-resource";

type BotState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; username: string };

function Command({ children }: { children: string }) {
  return <span className="font-mono text-text">{children}</span>;
}

function Instruction({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <p className="text-sm font-medium text-text">{title}</p>
      <p className="mt-1 text-sm leading-6 text-text-muted">{children}</p>
    </li>
  );
}

const botLinkClass =
  "font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:text-accent-hover";

function BotLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={botLinkClass}>
      {children}
      <span className="sr-only"> (opens Telegram)</span>
    </a>
  );
}

function telegramHref(username: string, query: string): string | null {
  if (!/^[A-Za-z0-9_]{5,32}$/.test(username)) return null;
  return `https://t.me/${username}${query}`;
}

function Instructions({ username }: { username: string }) {
  const handle = `@${username}`;
  const mention = `/start@${username}`;
  const direct = telegramHref(username, "?start=alerty");
  const group = telegramHref(username, "?startgroup=alerty");
  const channel = telegramHref(username, "?startchannel&admin=post_messages");
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-[65ch] text-sm leading-6 text-text">
        Open {direct ? <BotLink href={direct}>{handle}</BotLink> : <Command>{handle}</Command>}.
        The bot replies with a link that opens this dashboard.
      </p>
      <ul className="flex flex-col divide-y divide-border">
        <Instruction title="Groups">
          {group ? <BotLink href={group}>Invite the bot</BotLink> : "Invite the bot"}, then send{" "}
          <Command>/start</Command>. If other bots are in the group, send <Command>{mention}</Command>.
        </Instruction>
        <Instruction title="Direct messages">
          {direct ? <BotLink href={direct}>Open a chat with the bot</BotLink> : "Start a chat with the bot"}
          . It sends <Command>/start</Command> for you.
        </Instruction>
        <Instruction title="Channels">
          {channel ? (
            <BotLink href={channel}>Add the bot as an admin that can post messages</BotLink>
          ) : (
            "Add the bot as an admin that can post messages"
          )}
          , then send <Command>/start</Command>.
        </Instruction>
        <Instruction title="A forum topic">
          Send the command from inside that topic.
        </Instruction>
      </ul>
    </div>
  );
}

function SetupSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        Loading the Telegram bot
      </p>
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="mt-2 h-4 w-1/2" />
    </div>
  );
}

export function TelegramSetup() {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<BotState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getTelegramBot(controller.signal)
      .then((bot) => {
        if (!active) return;
        setState({ status: "ready", username: bot.username });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(loginHrefFromLocation());
          return;
        }
        setState({
          status: "error",
          message: messageOf(error, "Could not load the Telegram bot. Try again."),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, router]);

  if (state.status === "loading") return <SetupSkeleton />;
  if (state.status === "error") {
    return (
      <div className="flex flex-col items-start gap-3">
        <FieldError id="telegram-bot-error" error={state.message} />
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  return <Instructions username={state.username} />;
}
