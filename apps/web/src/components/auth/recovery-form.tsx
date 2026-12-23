"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { validatePhone } from "@/lib/auth/validation";
import { PhoneField, PrototypeNotice, SubmissionNotice, focusInvalidField } from "./auth-fields";

export function RecoveryForm() {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string>();
  const [submitted, setSubmitted] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextError = validatePhone(phone);
    setError(nextError);
    setSubmitted(false);
    if (nextError) {
      focusInvalidField(form.current);
      return;
    }
    setSubmitted(true);
  }
  return (
    <>
      <div className="auth-page-heading">
        <span className="auth-eyebrow">RETROUVEZ VOTRE ACCÈS</span>
        <h1>Mot de passe oublié ?</h1>
        <p>Indiquez le numéro utilisé pour votre compte.</p>
      </div>
      <PrototypeNotice />
      <form
        ref={form}
        onSubmit={submit}
        noValidate
        className="auth-form"
        aria-label="Récupération d’accès"
      >
        <PhoneField
          id="recovery-phone"
          name="phone"
          label="Numéro de téléphone"
          required
          value={phone}
          error={error}
          onChange={(event) => {
            setPhone(event.target.value);
            setError(undefined);
            setSubmitted(false);
          }}
        />
        {submitted && (
          <SubmissionNotice>
            La récupération d’accès sera activée avec le service de connexion. Aucun SMS ni message
            n’a été envoyé.
          </SubmissionNotice>
        )}
        <Button type="submit" variant="accent" className="auth-submit">
          Demander la récupération
        </Button>
      </form>
      <p className="auth-switch">
        <Link href="/connexion">Retour à la connexion</Link>
      </p>
    </>
  );
}
