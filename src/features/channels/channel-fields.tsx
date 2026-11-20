"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CheckboxField, SelectField, TextField } from "@/components/ui/field";
import { FieldError, fieldLabelClass } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import {
  discordConnect,
  listDiscordChannels,
  listDiscordGuilds,
  listSlackInstalls,
  slackConnect,
} from "@/features/channels/api";
import type { AlertMode, ChannelType, SlackInstall } from "@/features/channels/types";
import {
  SAVED_SLACK_DESTINATION,
  channelTypeLabel,
  slackDestinationLabel,
  type ChannelDraft,
  type ChannelFieldErrors,
} from "@/features/channels/validation";
import { loginHrefFromLocation } from "@/features/auth/return-path";
import { ApiError, isAbortError } from "@/lib/api";
import { messageOf } from "@/lib/use-client-resource";

const ALERT_MODE_OPTIONS: { value: AlertMode; label: string }[] = [
  { value: "down_and_recovery", label: "Down and recovery" },
  { value: "down_only", label: "Down only" },
];

const ALERT_MODE_HINT = "Down only skips the recovery alert. The test button still sends.";

const TYPE_OPTIONS: { value: ChannelType; label: string }[] = [
  { value: "email", label: "Email" },
  { value: "slack", label: "Slack" },
  { value: "discord", label: "Discord" },
  { value: "msteams", label: "Microsoft Teams" },
  { value: "telegram", label: "Telegram" },
  { value: "ntfy", label: "ntfy" },
  { value: "pagerduty", label: "PagerDuty" },
  { value: "apprise", label: "Apprise" },
  { value: "webhook", label: "Webhook" },
];

export function ChannelFields({
  idPrefix,
  draft,
  errors,
  disabled,
  lockType = false,
  showEnabled = true,
  onChange,
}: {
  idPrefix: string;
  draft: ChannelDraft;
  errors: ChannelFieldErrors;
  disabled: boolean;
  lockType?: boolean;
  showEnabled?: boolean;
  onChange: (patch: Partial<ChannelDraft>) => void;
}) {
  return (
    <>
      <TextField
        id={`${idPrefix}-name`}
        label="Name"
        name="name"
        value={draft.name}
        required
        maxLength={200}
        autoComplete="off"
        disabled={disabled}
        error={errors.name}
        onChange={(value) => onChange({ name: value })}
      />
      {lockType ? (
        <div>
          <p className="text-xs font-medium tracking-wide text-text-muted uppercase">Type</p>
          <p className="mt-1 text-sm text-text">{channelTypeLabel(draft.type)}</p>
        </div>
      ) : (
        <SelectField
          id={`${idPrefix}-type`}
          label="Type"
          name="type"
          value={draft.type}
          disabled={disabled}
          error={errors.type}
          options={TYPE_OPTIONS}
          onChange={(value) => {
            if (
              value === "email" ||
              value === "slack" ||
              value === "discord" ||
              value === "msteams" ||
              value === "telegram" ||
              value === "ntfy" ||
              value === "pagerduty" ||
              value === "apprise" ||
              value === "webhook"
            ) {
              onChange(
                value === "ntfy" && draft.serverUrl.trim() === ""
                  ? { type: value, serverUrl: "https://ntfy.sh" }
                  : value === "slack"
                    ? { type: value, slackKind: "connect" }
                    : { type: value },
              );
            }
          }}
        />
      )}
      {draft.type === "email" ? (
        <TextField
          id={`${idPrefix}-to`}
          label="Email address"
          name="to"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={draft.to}
          required
          disabled={disabled}
          error={errors.to}
          onChange={(value) => onChange({ to: value })}
        />
      ) : null}
      {draft.type === "msteams" ? (
        <TextField
          id={`${idPrefix}-webhook`}
          label="Microsoft Teams incoming webhook URL"
          name="webhook_url"
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={draft.webhookUrl}
          required
          disabled={disabled}
          error={errors.webhook_url}
          hint="https URL."
          onChange={(value) => onChange({ webhookUrl: value })}
        />
      ) : null}
      {draft.type === "slack" && draft.slackKind === "webhook" ? (
        <TextField
          id={`${idPrefix}-webhook`}
          label="Webhook URL"
          name="webhook_url"
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={draft.webhookUrl}
          required
          disabled={disabled}
          error={errors.webhook_url}
          hint="https URL."
          onChange={(value) => onChange({ webhookUrl: value })}
        />
      ) : null}
      {draft.type === "slack" && draft.slackKind === "connect" ? (
        <SlackConnectFields
          idPrefix={idPrefix}
          installId={draft.installId}
          channelId={draft.slackChannelId}
          teamId={draft.slackTeamId}
          channelName={draft.slackChannelName}
          teamName={draft.slackTeamName}
          error={errors.install_id}
          disabled={disabled}
          onChange={onChange}
        />
      ) : null}
      {draft.type === "discord" && draft.discordKind === "webhook" ? (
        <TextField
          id={`${idPrefix}-webhook`}
          label="Discord incoming webhook URL"
          name="webhook_url"
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={draft.webhookUrl}
          required
          disabled={disabled}
          error={errors.webhook_url}
          hint="https URL."
          onChange={(value) => onChange({ webhookUrl: value })}
        />
      ) : null}
      {draft.type === "discord" && draft.discordKind === "bot" ? (
        <DiscordBotFields
          idPrefix={idPrefix}
          guildId={draft.guildId}
          channelId={draft.channelId}
          errors={errors}
          disabled={disabled}
          onChange={onChange}
        />
      ) : null}
      {draft.type === "telegram" && draft.telegramKind === "legacy" ? (
        <>
          <TextField
            id={`${idPrefix}-token`}
            label="Bot token"
            name="bot_token"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.botToken}
            required
            disabled={disabled}
            error={errors.bot_token}
            onChange={(value) => onChange({ botToken: value })}
          />
          <TextField
            id={`${idPrefix}-chat`}
            label="Chat id"
            name="chat_id"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.chatId}
            required
            disabled={disabled}
            error={errors.chat_id}
            onChange={(value) => onChange({ chatId: value })}
          />
        </>
      ) : null}
      {draft.type === "ntfy" ? (
        <>
          <TextField
            id={`${idPrefix}-server`}
            label="Server URL"
            name="server_url"
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.serverUrl}
            required
            disabled={disabled}
            error={errors.server_url}
            hint="http or https, with a host and no path."
            onChange={(value) => onChange({ serverUrl: value })}
          />
          <TextField
            id={`${idPrefix}-topic`}
            label="Topic"
            name="topic"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.topic}
            required
            maxLength={64}
            disabled={disabled}
            error={errors.topic}
            onChange={(value) => onChange({ topic: value })}
          />
          <TextField
            id={`${idPrefix}-access-token`}
            label="Access token"
            name="token"
            type="password"
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.token}
            disabled={disabled}
            error={errors.token}
            hint="The token is optional. A topic on a public server does not need one."
            onChange={(value) => onChange({ token: value })}
          />
        </>
      ) : null}
      {draft.type === "pagerduty" ? (
        <TextField
          id={`${idPrefix}-integration-key`}
          label="Integration key"
          name="integration_key"
          type="password"
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          value={draft.integrationKey}
          required
          disabled={disabled}
          error={errors.integration_key}
          hint="A down alert opens an event for that monitor, and a recovery resolves it."
          onChange={(value) => onChange({ integrationKey: value })}
        />
      ) : null}
      {draft.type === "apprise" ? (
        <TextField
          id={`${idPrefix}-url`}
          label="Apprise URL"
          name="url"
          type="password"
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          value={draft.url}
          required
          disabled={disabled}
          error={errors.url}
          hint="One URL reaches Signal, Matrix, Gotify, and the other services Apprise supports. There is no separate channel type for them."
          onChange={(value) => onChange({ url: value })}
        />
      ) : null}
      {draft.type === "webhook" ? (
        <>
          <TextField
            id={`${idPrefix}-url`}
            label="URL"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.url}
            required
            disabled={disabled}
            error={errors.url}
            onChange={(value) => onChange({ url: value })}
          />
          <TextField
            id={`${idPrefix}-secret`}
            label="Secret"
            name="secret"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.secret}
            disabled={disabled}
            error={errors.secret}
            hint="Optional. Leave empty to omit the secret."
            onChange={(value) => onChange({ secret: value })}
          />
        </>
      ) : null}
      <SelectField
        id={`${idPrefix}-alert-mode`}
        label="Alert mode"
        name="alert_mode"
        value={draft.alertMode}
        disabled={disabled}
        error={errors.alert_mode}
        hint={ALERT_MODE_HINT}
        options={ALERT_MODE_OPTIONS}
        onChange={(value) => {
          if (value === "down_and_recovery" || value === "down_only") {
            onChange({ alertMode: value });
          }
        }}
      />
      {showEnabled ? (
        <CheckboxField
          id={`${idPrefix}-enabled`}
          label="Enabled"
          checked={draft.enabled}
          disabled={disabled}
          hint="Enabled channels send alerts."
          onChange={(enabled) => onChange({ enabled })}
        />
      ) : null}
    </>
  );
}

type DirectoryState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: { id: string; name: string }[] };

const EMPTY_DIRECTORY: { id: string; name: string }[] = [];

function useDiscordGuilds() {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DirectoryState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    listDiscordGuilds(controller.signal)
      .then((data) => {
        if (!active) return;
        setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(loginHrefFromLocation());
          return;
        }
        setState({
          status: "error",
          message: messageOf(error, "Could not load Discord servers. Try again."),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, router]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  return { state, retry };
}

function useDiscordChannelList(
  guildId: string,
  channelId: string,
  onChannelMissing: () => void,
) {
  const router = useRouter();
  const channelIdRef = useRef(channelId);
  const onMissingRef = useRef(onChannelMissing);
  const [request, setRequest] = useState(0);
  const [loaded, setLoaded] = useState<{
    guildId: string;
    request: number;
    state: Exclude<DirectoryState, { status: "loading" }>;
  } | null>(null);

  useEffect(() => {
    channelIdRef.current = channelId;
  }, [channelId]);

  useEffect(() => {
    onMissingRef.current = onChannelMissing;
  }, [onChannelMissing]);

  useEffect(() => {
    if (!guildId) return;
    const controller = new AbortController();
    let active = true;
    const requestId = request;
    const requestedGuild = guildId;
    listDiscordChannels(guildId, controller.signal)
      .then((data) => {
        if (!active) return;
        setLoaded({
          guildId: requestedGuild,
          request: requestId,
          state: { status: "ready", data },
        });
        const selected = channelIdRef.current;
        if (selected && !data.some((channel) => channel.id === selected)) {
          onMissingRef.current();
        }
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(loginHrefFromLocation());
          return;
        }
        setLoaded({
          guildId: requestedGuild,
          request: requestId,
          state: {
            status: "error",
            message: messageOf(error, "Could not load Discord channels. Try again."),
          },
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [guildId, request, router]);

  const state: DirectoryState | { status: "idle" } = !guildId
    ? { status: "idle" }
    : loaded && loaded.guildId === guildId && loaded.request === request
      ? loaded.state
      : { status: "loading" };

  function retry() {
    setRequest((value) => value + 1);
  }

  return { state, retry };
}

type InstallState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: SlackInstall[] };

const EMPTY_INSTALLS: SlackInstall[] = [];

function useSlackInstalls(
  installId: string,
  channelId: string,
  teamId: string,
  channelName: string,
  onResolve: (patch: Partial<ChannelDraft>) => void,
) {
  const router = useRouter();
  const onResolveRef = useRef(onResolve);
  const selectionRef = useRef({ installId, channelId, teamId, channelName });
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<InstallState>({ status: "loading" });

  useEffect(() => {
    onResolveRef.current = onResolve;
  }, [onResolve]);

  useEffect(() => {
    selectionRef.current = { installId, channelId, teamId, channelName };
  }, [installId, channelId, teamId, channelName]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    listSlackInstalls(controller.signal)
      .then((data) => {
        if (!active) return;
        setState({ status: "ready", data });
        const current = selectionRef.current;
        const match =
          current.channelId !== ""
            ? data.find(
                (item) => item.channel_id === current.channelId && item.team_id === current.teamId,
              )
            : undefined;
        if (
          match &&
          (current.installId === "" || current.installId === SAVED_SLACK_DESTINATION)
        ) {
          onResolveRef.current({ installId: match.id, slackBaseline: match.id });
          return;
        }
        if (
          current.installId !== "" &&
          current.installId !== SAVED_SLACK_DESTINATION &&
          !data.some((item) => item.id === current.installId)
        ) {
          if (current.channelName !== "") {
            onResolveRef.current({
              installId: SAVED_SLACK_DESTINATION,
              slackBaseline: SAVED_SLACK_DESTINATION,
            });
          } else {
            onResolveRef.current({ installId: "" });
          }
        }
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(loginHrefFromLocation());
          return;
        }
        setState({
          status: "error",
          message: messageOf(error, "Could not load Slack channels. Try again."),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, router]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  return { state, retry };
}

function FieldSkeleton({ label, status }: { label: string; status: string }) {
  return (
    <div className="flex flex-col gap-1.5" aria-busy="true">
      <p className={fieldLabelClass}>{label}</p>
      <Skeleton className="h-11 w-full rounded-md sm:h-9" />
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  );
}

function ConnectSlackButton({
  describedBy,
  pending,
  disabled,
  onConnect,
}: {
  describedBy?: string;
  pending: boolean;
  disabled: boolean;
  onConnect: () => void;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      className="self-start"
      pending={pending}
      pendingLabel="Connecting"
      disabled={disabled}
      aria-describedby={describedBy}
      onClick={onConnect}
    >
      Connect Slack
    </Button>
  );
}

function SlackConnectFields({
  idPrefix,
  installId,
  channelId,
  teamId,
  channelName,
  teamName,
  error,
  disabled,
  onChange,
}: {
  idPrefix: string;
  installId: string;
  channelId: string;
  teamId: string;
  channelName: string;
  teamName: string;
  error?: string;
  disabled: boolean;
  onChange: (patch: Partial<ChannelDraft>) => void;
}) {
  const installs = useSlackInstalls(installId, channelId, teamId, channelName, onChange);
  const [connectPending, setConnectPending] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const rows = installs.state.status === "ready" ? installs.state.data : EMPTY_INSTALLS;
  const savedUnmatched =
    installs.state.status === "ready" &&
    channelName !== "" &&
    !rows.some((item) => item.channel_id === channelId && item.team_id === teamId);
  const showEmpty = installs.state.status === "ready" && rows.length === 0;
  const showSelect = installs.state.status === "ready" && (rows.length > 0 || savedUnmatched);
  const emptyId = `${idPrefix}-slack-empty`;
  const options = savedUnmatched
    ? [{ value: SAVED_SLACK_DESTINATION, label: slackDestinationLabel(channelName, teamName) }]
    : [{ value: "", label: "Choose a channel" }];
  for (const install of rows) {
    options.push({
      value: install.id,
      label: slackDestinationLabel(install.channel_name, install.team_name),
    });
  }
  const selectValue = options.some((option) => option.value === installId) ? installId : "";

  async function onConnect() {
    if (connectPending || disabled) return;
    setConnectPending(true);
    setConnectError(null);
    try {
      const { url } = await slackConnect();
      window.location.assign(url);
    } catch (connectFailure) {
      setConnectError(messageOf(connectFailure, "Could not connect Slack. Try again."));
      setConnectPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {showEmpty ? (
        <p id={emptyId} className="max-w-[65ch] text-sm leading-5 text-text-muted">
          Connect Slack opens Slack to pick a workspace and a channel.
        </p>
      ) : null}
      <ConnectSlackButton
        describedBy={showEmpty ? emptyId : undefined}
        pending={connectPending}
        disabled={disabled}
        onConnect={() => {
          void onConnect();
        }}
      />
      <FieldError id={`${idPrefix}-slack-connect-error`} error={connectError ?? undefined} />
      {installs.state.status === "loading" ? (
        <FieldSkeleton label="Channel" status="Loading channels" />
      ) : null}
      {installs.state.status === "error" ? (
        <div className="flex flex-col items-start gap-2">
          <p className={fieldLabelClass}>Channel</p>
          <FieldError id={`${idPrefix}-installs-error`} error={installs.state.message} />
          <Button type="button" variant="secondary" className="self-start" onClick={installs.retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {showSelect ? (
        <SelectField
          id={`${idPrefix}-channel`}
          label="Channel"
          name="install_id"
          value={selectValue}
          required
          disabled={disabled || connectPending}
          error={error}
          options={options}
          onChange={(value) => onChange({ installId: value })}
        />
      ) : null}
      {!showSelect && error ? (
        <FieldError id={`${idPrefix}-install-error`} error={error} />
      ) : null}
    </div>
  );
}

function ConnectDiscordButton({
  describedBy,
  pending,
  disabled,
  onConnect,
}: {
  describedBy?: string;
  pending: boolean;
  disabled: boolean;
  onConnect: () => void;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      className="self-start"
      pending={pending}
      pendingLabel="Connecting"
      disabled={disabled}
      aria-describedby={describedBy}
      onClick={onConnect}
    >
      Connect Discord
    </Button>
  );
}

function DiscordBotFields({
  idPrefix,
  guildId,
  channelId,
  errors,
  disabled,
  onChange,
}: {
  idPrefix: string;
  guildId: string;
  channelId: string;
  errors: ChannelFieldErrors;
  disabled: boolean;
  onChange: (patch: Partial<ChannelDraft>) => void;
}) {
  const guilds = useDiscordGuilds();
  const channels = useDiscordChannelList(guildId, channelId, () => onChange({ channelId: "" }));
  const [connectPending, setConnectPending] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const guildRows = guilds.state.status === "ready" ? guilds.state.data : EMPTY_DIRECTORY;
  const channelRows = channels.state.status === "ready" ? channels.state.data : EMPTY_DIRECTORY;
  const guildKnown = guildRows.some((guild) => guild.id === guildId);
  const serverOptions = [{ value: "", label: "Choose a server" }];
  for (const guild of guildRows) {
    serverOptions.push({ value: guild.id, label: guild.name });
  }
  if (guildId && guilds.state.status === "ready" && !guildKnown) {
    serverOptions.push({ value: guildId, label: "Selected server" });
  }
  const serverValue = serverOptions.some((option) => option.value === guildId) ? guildId : "";
  const channelKnown = channelRows.some((channel) => channel.id === channelId);
  const showEmpty = guilds.state.status === "ready" && guildRows.length === 0 && guildId === "";
  const showServerSelect = guilds.state.status === "ready" && (guildRows.length > 0 || guildId !== "");
  const emptyId = `${idPrefix}-discord-empty`;

  async function onConnect() {
    if (connectPending || disabled) return;
    setConnectPending(true);
    setConnectError(null);
    try {
      const { url } = await discordConnect();
      window.location.assign(url);
    } catch (error) {
      setConnectError(messageOf(error, "Could not connect Discord. Try again."));
      setConnectPending(false);
    }
  }

  function chooseServer(value: string) {
    onChange({ guildId: value, channelId: "" });
  }

  const connect = (
    <ConnectDiscordButton
      describedBy={showEmpty ? emptyId : undefined}
      pending={connectPending}
      disabled={disabled}
      onConnect={() => {
        void onConnect();
      }}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      {showEmpty ? (
        <p id={emptyId} className="max-w-[65ch] text-sm leading-5 text-text-muted">
          Connect Discord opens Discord to pick a server. Then pick a channel here.
        </p>
      ) : null}
      {connect}
      <FieldError id={`${idPrefix}-discord-connect-error`} error={connectError ?? undefined} />
      {guilds.state.status === "loading" ? (
        <FieldSkeleton label="Server" status="Loading servers" />
      ) : null}
      {guilds.state.status === "error" ? (
        <div className="flex flex-col items-start gap-2">
          <FieldError id={`${idPrefix}-guilds-error`} error={guilds.state.message} />
          <Button type="button" variant="secondary" className="self-start" onClick={guilds.retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {showServerSelect ? (
        <SelectField
          id={`${idPrefix}-guild`}
          label="Server"
          name="guild_id"
          value={serverValue}
          required
          disabled={disabled || connectPending}
          error={errors.guild_id}
          options={serverOptions}
          onChange={chooseServer}
        />
      ) : null}
      {guildId ? (
        <DiscordChannelSelect
          idPrefix={idPrefix}
          channelId={channelId}
          channelKnown={channelKnown}
          state={channels.state}
          disabled={disabled || connectPending}
          error={errors.channel_id}
          onRetry={channels.retry}
          onChange={(value) => onChange({ channelId: value })}
        />
      ) : showServerSelect ? (
        <SelectField
          id={`${idPrefix}-channel`}
          label="Channel"
          name="channel_id"
          value=""
          required
          disabled
          hint="Choose a server to see its channels."
          options={[{ value: "", label: "Choose a channel" }]}
          onChange={() => {}}
        />
      ) : null}
    </div>
  );
}

function DiscordChannelSelect({
  idPrefix,
  channelId,
  channelKnown,
  state,
  disabled,
  error,
  onRetry,
  onChange,
}: {
  idPrefix: string;
  channelId: string;
  channelKnown: boolean;
  state: DirectoryState | { status: "idle" };
  disabled: boolean;
  error?: string;
  onRetry: () => void;
  onChange: (value: string) => void;
}) {
  if (state.status === "loading" || state.status === "idle") {
    return <FieldSkeleton label="Channel" status="Loading channels" />;
  }
  if (state.status === "error") {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className={fieldLabelClass}>Channel</p>
        <FieldError id={`${idPrefix}-channels-error`} error={state.message} />
        <Button type="button" variant="secondary" className="self-start" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  const options = [
    { value: "", label: "Choose a channel" },
    ...state.data.map((channel) => ({ value: channel.id, label: `#${channel.name.replace(/^#/, "")}` })),
  ];
  return (
    <SelectField
      id={`${idPrefix}-channel`}
      label="Channel"
      name="channel_id"
      value={channelKnown ? channelId : ""}
      required
      disabled={disabled}
      error={error}
      hint={state.data.length === 0 ? "This server has no channels." : undefined}
      options={options}
      onChange={onChange}
    />
  );
}
