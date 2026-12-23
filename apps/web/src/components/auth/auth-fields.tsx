"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff, Info } from "lucide-react";

type FieldProps = ComponentProps<"input"> & { label: string; error?: string; hint?: string };

export function AuthField({ label, error, hint, id, className, ...props }: FieldProps) {
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input
        {...props}
        id={id}
        className={className}
        aria-invalid={Boolean(error)}
        aria-describedby={
          [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined
        }
      />
      {hint && (
        <p id={`${id}-hint`} className="auth-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="auth-field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function PhoneField(props: Omit<FieldProps, "type" | "inputMode" | "autoComplete">) {
  return (
    <AuthField
      {...props}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      maxLength={24}
      placeholder="77 123 45 67"
      hint="Sénégal (+221). Le préfixe +221 est aussi accepté."
    />
  );
}

export function PasswordField({ label, error, hint, id, ...props }: FieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password-control">
        <input
          {...props}
          id={id}
          type={visible ? "text" : "password"}
          maxLength={128}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={
            [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined
          }
        />
        <button
          type="button"
          aria-label={`${visible ? "Masquer" : "Afficher"} : ${label.toLowerCase()}`}
          aria-controls={id}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="auth-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="auth-field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function PrototypeNotice() {
  return (
    <div className="auth-prototype-note">
      <Info size={18} aria-hidden="true" />
      <p>
        <strong>Prototype de démonstration.</strong> Utilisez des informations fictives. La
        connexion et la création de compte ne sont pas encore activées.
      </p>
    </div>
  );
}

export function SubmissionNotice({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-submission-notice" role="status" tabIndex={-1}>
      <Info size={20} aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

export function focusInvalidField(form: HTMLFormElement | null) {
  requestAnimationFrame(() =>
    form?.querySelector<HTMLInputElement>("input[aria-invalid='true']")?.focus(),
  );
}
