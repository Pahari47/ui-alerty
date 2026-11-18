import { CheckboxField, SelectField, TextField } from "@/components/ui/field";
import type { ChannelType } from "@/features/channels/types";
import type { AlertMode } from "@/features/channels/types";
import {
  channelTypeLabel,
  type ChannelDraft,
  type ChannelFieldErrors,
} from "@/features/channels/validation";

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
      {draft.type === "slack" || draft.type === "discord" || draft.type === "msteams" ? (
        <TextField
          id={`${idPrefix}-webhook`}
          label={
            draft.type === "discord"
              ? "Discord incoming webhook URL"
              : draft.type === "msteams"
                ? "Microsoft Teams incoming webhook URL"
                : "Webhook URL"
          }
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
      {draft.type === "telegram" ? (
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
