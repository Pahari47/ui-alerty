import { textInputClass } from "@/features/auth/classes";

function describedBy(hintId: string, errorId: string, hint?: string, error?: string) {
  return [hint ? hintId : null, error ? errorId : null]
    .filter((item) => item !== null)
    .join(" ");
}

function HintAndError({
  hintId,
  errorId,
  hint,
  error,
}: {
  hintId: string;
  errorId: string;
  hint?: string;
  error?: string;
}) {
  return (
    <>
      {hint ? (
        <p id={hintId} className="text-sm text-ink/80">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
    </>
  );
}

export function TextField({
  id,
  label,
  type = "text",
  name,
  value,
  onChange,
  error,
  hint,
  disabled = false,
  required = false,
  autoComplete,
  min,
  max,
  step,
  maxLength,
  inputMode,
  spellCheck,
  autoCapitalize,
  placeholder,
}: {
  id: string;
  label: string;
  type?: "text" | "email" | "password" | "url" | "number";
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  inputMode?: "text" | "numeric" | "email" | "url" | "decimal";
  spellCheck?: boolean;
  autoCapitalize?: "none" | "off" | "sentences";
  placeholder?: string;
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const description = describedBy(hintId, errorId, hint, error);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        required={required}
        disabled={disabled}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        spellCheck={spellCheck}
        inputMode={inputMode}
        min={min}
        max={max}
        step={step}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={description || undefined}
        className={textInputClass}
        onChange={(event) => onChange(event.target.value)}
      />
      <HintAndError hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  );
}

export function SelectField({
  id,
  label,
  name,
  value,
  onChange,
  options,
  error,
  hint,
  disabled = false,
  required = false,
}: {
  id: string;
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const description = describedBy(hintId, errorId, hint, error);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={description || undefined}
        className={textInputClass}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <HintAndError hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  );
}

export function CheckboxField({
  id,
  label,
  checked,
  onChange,
  disabled = false,
  hint,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  hint?: string;
}) {
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="inline-flex min-h-11 items-center gap-3 text-base font-bold text-ink">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-describedby={hint ? hintId : undefined}
          className="size-5 accent-blaze"
          onChange={(event) => onChange(event.target.checked)}
        />
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-ink/80">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
