import { CheckboxField, SelectField, TextField } from "@/components/ui/field";
import type { ChannelType } from "@/features/channels/types";
import {
  channelTypeLabel,
  type ChannelDraft,
  type ChannelFieldErrors,
} from "@/features/channels/validation";

const TYPE_OPTIONS: { value: ChannelType; label: string }[] = [
  { value: "email", label: "Email" },
  { value: "slack", label: "Slack" },
  { value: "telegram", label: "Telegram" },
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
              value === "telegram" ||
              value === "webhook"
            ) {
              onChange({ type: value });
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
      {draft.type === "slack" ? (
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
      {showEnabled ? (
        <CheckboxField
          id={`${idPrefix}-enabled`}
          label="Enabled"
          checked={draft.enabled}
          disabled={disabled}
          hint="Enabled channels receive down alerts and recovery alerts."
          onChange={(enabled) => onChange({ enabled })}
        />
      ) : null}
    </>
  );
}
