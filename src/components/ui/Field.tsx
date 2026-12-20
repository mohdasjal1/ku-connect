"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Icon } from "./Icon";

// Field (design-system component, kc-field). Label above the input (never placeholder-only); help text
// below; on error the brick message replaces the help, the border thickens and aria-invalid is set.
// Help or error is linked with aria-describedby.

type FieldChrome = { label: string; help?: ReactNode; error?: ReactNode; labelAction?: ReactNode };

function useFieldIds(id?: string) {
  const auto = useId();
  const inputId = id ?? `f${auto}`;
  return { inputId, describedId: `${inputId}-desc` };
}

function FieldShell({ label, help, error, labelAction, inputId, describedId, children }: FieldChrome & { inputId: string; describedId: string; children: ReactNode }) {
  return (
    <div className={error ? "kc-field is-error" : "kc-field"}>
      {labelAction ? (
        <div className="kc-field-head">
          <label htmlFor={inputId}>{label}</label>
          {labelAction}
        </div>
      ) : (
        <label htmlFor={inputId}>{label}</label>
      )}
      {children}
      {error ? (
        <div id={describedId} className="kc-error-text">
          <Icon name="alert" size={16} strokeWidth={2} />
          <span>{error}</span>
        </div>
      ) : help ? (
        <div id={describedId} className="kc-help">
          {help}
        </div>
      ) : null}
    </div>
  );
}

type TextFieldProps = FieldChrome & Omit<InputHTMLAttributes<HTMLInputElement>, "className">;

export function TextField({ label, help, error, labelAction, id, type, ...input }: TextFieldProps) {
  const { inputId, describedId } = useFieldIds(id);
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  const field = (
    <input
      id={inputId}
      className="kc-input"
      aria-invalid={error ? true : undefined}
      aria-describedby={error || help ? describedId : undefined}
      type={isPassword && shown ? "text" : type}
      {...input}
    />
  );
  return (
    <FieldShell label={label} help={help} error={error} labelAction={labelAction} inputId={inputId} describedId={describedId}>
      {isPassword ? (
        // Show / hide (T-19): the eye sits inside the field; the field keeps its value and focus.
        <div className="kc-input-wrap kc-input-wrap-password">
          {field}
          <button
            type="button"
            className="kc-input-toggle"
            aria-label={shown ? "Hide password" : "Show password"}
            aria-pressed={shown}
            aria-controls={inputId}
            disabled={input.disabled}
            onClick={() => setShown((v) => !v)}
          >
            <Icon name={shown ? "eye-off" : "eye"} size={20} />
          </button>
        </div>
      ) : (
        field
      )}
    </FieldShell>
  );
}

type SelectFieldProps = FieldChrome &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> & {
    options: { value: string; label: string }[];
    placeholder?: string;
  };

export function SelectField({ label, help, error, labelAction, id, options, placeholder, ...select }: SelectFieldProps) {
  const { inputId, describedId } = useFieldIds(id);
  return (
    <FieldShell label={label} help={help} error={error} labelAction={labelAction} inputId={inputId} describedId={describedId}>
      <select
        id={inputId}
        className="kc-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? describedId : undefined}
        {...select}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
