"use client";

import { FieldError, FormField, fieldDescribedBy } from "@/components/ui/form-field";
import { cx } from "@/components/ui/cx";
import { Input, controlClass } from "@/components/ui/input";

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
  return (
    <FormField id={id} label={label} hint={hint} error={error}>
      <Input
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
        aria-describedby={fieldDescribedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      />
    </FormField>
  );
}

export function TextAreaField({
  id,
  label,
  name,
  value,
  onChange,
  error,
  hint,
  disabled = false,
  required = false,
  maxLength,
  rows = 4,
  placeholder,
  spellCheck,
}: {
  id: string;
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  maxLength?: number;
  rows?: number;
  placeholder?: string;
  spellCheck?: boolean;
}) {
  return (
    <FormField id={id} label={label} hint={hint} error={error}>
      <textarea
        id={id}
        name={name}
        value={value}
        required={required}
        disabled={disabled}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        spellCheck={spellCheck}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, hint, error)}
        className={cx(controlClass, "resize-y py-2 leading-6 placeholder:text-placeholder")}
        onChange={(event) => onChange(event.target.value)}
      />
    </FormField>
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
  return (
    <FormField id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        name={name}
        value={value}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, hint, error)}
        className={controlClass}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}

export function CheckboxField({
  id,
  label,
  checked,
  onChange,
  disabled = false,
  hint,
  error,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  hint?: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="inline-flex min-h-11 items-center gap-3 text-sm font-medium text-text">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, hint, error)}
          className="size-4 accent-accent disabled:cursor-not-allowed"
          onChange={(event) => onChange(event.target.checked)}
        />
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="max-w-[65ch] text-sm leading-5 text-text-muted">
          {hint}
        </p>
      ) : null}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

export function FilterField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="w-full max-w-sm">
      <FormField id={id} label={label}>
        <Input
          id={id}
          type="search"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      </FormField>
    </div>
  );
}
