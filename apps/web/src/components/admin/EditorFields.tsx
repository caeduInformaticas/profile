import { useId, type ReactNode } from "react";
import { ChevronDown, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import type { I18nText, Locale } from "@portfolio/content";
import { words } from "../UI";

export function Field({
  label,
  value,
  onChange,
  hint,
  type = "text",
  multiline = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  type?: string;
  multiline?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="editor-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          rows={4}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          placeholder={placeholder}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          placeholder={placeholder}
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}
export function LocalField({
  label,
  value,
  onChange,
  language,
  multiline = false,
  hint,
}: {
  label: string;
  value: I18nText;
  onChange: (value: I18nText) => void;
  language: Locale;
  multiline?: boolean;
  hint?: string;
}) {
  return (
    <Field
      label={`${label} · ${language.toUpperCase()}`}
      value={value[language]}
      onChange={(next) => onChange({ ...value, [language]: next })}
      multiline={multiline}
      hint={hint}
    />
  );
}
export function EditorSection({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="editor-section-heading">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function EditorRecord({
  title,
  subtitle,
  badge,
  children,
  initialOpen = false,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  children: ReactNode;
  initialOpen?: boolean;
}) {
  return (
    <details className="editor-record" open={initialOpen || undefined}>
      <summary>
        <span className="record-label">
          <strong>{title}</strong>
          {subtitle && <small>{subtitle}</small>}
        </span>
        {badge}
        <ChevronDown size={20} className="record-chevron" aria-hidden="true" />
      </summary>
      <div className="record-body">{children}</div>
    </details>
  );
}
export function OrderControls({
  index,
  length,
  onMove,
  locale,
}: {
  index: number;
  length: number;
  onMove: (delta: number) => void;
  locale: Locale;
}) {
  return (
    <div className="record-order">
      <span>{words(locale, "Orden de presentación", "Display order")}</span>
      <div>
        <button
          type="button"
          className="button button-small button-secondary"
          disabled={index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUp size={16} />
          {words(locale, "Subir", "Move up")}
        </button>
        <button
          type="button"
          className="button button-small button-secondary"
          disabled={index === length - 1}
          onClick={() => onMove(1)}
        >
          <ArrowDown size={16} />
          {words(locale, "Bajar", "Move down")}
        </button>
      </div>
    </div>
  );
}
export function RemoveButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" className="remove-button" onClick={onClick}>
      <Trash2 size={17} />
      {children}
    </button>
  );
}
