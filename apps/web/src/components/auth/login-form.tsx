"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasErrors, validateLogin, type FormErrors } from "@/lib/auth/validation";
import {
  PhoneField,
  PasswordField,
  PrototypeNotice,
  SubmissionNotice,
  focusInvalidField,
} from "./auth-fields";

export function LoginForm() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateLogin(phone, password);
    setErrors(nextErrors);
    setSubmitted(false);
    if (hasErrors(nextErrors)) {
      focusInvalidField(form.current);
      return;
    }
    setPassword("");
    setSubmitted(true);
  }
  return (
    <>
      <div className="auth-page-heading">
        <span className="auth-eyebrow">VOTRE ESPACE EMAD AGRI</span>
        <h1>
          Heureux de vous
          <br className="auth-mobile-break" /> retrouver.
        </h1>
        <p>Connectez-vous pour suivre votre activité.</p>
      </div>
      <PrototypeNotice />
      <form ref={form} onSubmit={submit} noValidate className="auth-form" aria-label="Connexion">
        <PhoneField
          id="login-phone"
          name="phone"
          label="Numéro de téléphone"
          required
          value={phone}
          error={errors.phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setSubmitted(false);
            setErrors((old) => ({ ...old, phone: undefined }));
          }}
        />
        <PasswordField
          id="login-password"
          name="password"
          label="Mot de passe"
          autoComplete="current-password"
          required
          placeholder="Votre mot de passe"
          value={password}
          error={errors.password}
          onChange={(event) => {
            setPassword(event.target.value);
            setSubmitted(false);
            setErrors((old) => ({ ...old, password: undefined }));
          }}
        />
        <div className="auth-forgot-row">
          <Link href="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
        </div>
        {submitted && (
          <SubmissionNotice>
            La connexion sera disponible après activation du service. Aucun identifiant n’a été
            envoyé et aucune session n’a été ouverte.
          </SubmissionNotice>
        )}
        <Button type="submit" variant="accent" className="auth-submit">
          <LogIn size={19} aria-hidden="true" />
          Se connecter
        </Button>
      </form>
      <p className="auth-switch">
        Vous découvrez EMAD AGRI ? <Link href="/inscription">Créer un compte</Link>
      </p>
      <div className="auth-explore">
        <span>Juste un premier tour ?</span>
        <Link href="/catalogue">Explorer le marché de démonstration</Link>
      </div>
    </>
  );
}
