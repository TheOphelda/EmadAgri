"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Building2, Check, ShoppingBasket, Sprout, UserRoundPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  hasErrors,
  validateRegistration,
  type FormErrors,
  type PublicAccountType,
  type RegistrationValues,
} from "@/lib/auth/validation";
import {
  AuthField,
  PhoneField,
  PasswordField,
  PrototypeNotice,
  SubmissionNotice,
  focusInvalidField,
} from "./auth-fields";

const accountTypes = [
  {
    id: "producer",
    title: "Producteur",
    description: "Je propose mes récoltes et suis mes lots.",
    icon: Sprout,
  },
  {
    id: "buyer_individual",
    title: "Acheteur particulier",
    description: "J’achète des produits pour mes besoins.",
    icon: ShoppingBasket,
  },
  {
    id: "buyer_business",
    title: "Acheteur professionnel",
    description: "J’approvisionne mon commerce ou ma structure.",
    icon: Building2,
  },
] as const;
const initial: RegistrationValues = {
  accountType: "producer",
  fullName: "",
  company: "",
  phone: "",
  password: "",
  confirmation: "",
};

export function RegisterForm() {
  const [step, setStep] = useState<1 | 2>(1);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const account = accountTypes.find((item) => item.id === values.accountType)!;
  function update<K extends keyof RegistrationValues>(key: K, value: RegistrationValues[K]) {
    setValues((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({
      ...old,
      [key]: undefined,
      ...(key === "password" ? { confirmation: undefined } : {}),
    }));
    setSubmitted(false);
  }
  function goTo(next: 1 | 2) {
    setStep(next);
    setErrors({});
    setSubmitted(false);
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "start" });
    });
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 1) {
      goTo(2);
      return;
    }
    const nextErrors = validateRegistration(values);
    setErrors(nextErrors);
    setSubmitted(false);
    if (hasErrors(nextErrors)) {
      focusInvalidField(form.current);
      return;
    }
    setValues((old) => ({ ...old, password: "", confirmation: "" }));
    setSubmitted(true);
  }
  return (
    <>
      <div className="auth-stepper" aria-label={`Inscription, étape ${step} sur 2`}>
        <span
          className={step === 1 ? "current" : "done"}
          aria-current={step === 1 ? "step" : undefined}
        >
          <i aria-hidden="true">{step === 2 ? <Check size={14} /> : "1"}</i>Mon activité
        </span>
        <span className="auth-step-line" aria-hidden="true" />
        <span
          className={step === 2 ? "current" : ""}
          aria-current={step === 2 ? "step" : undefined}
        >
          <i aria-hidden="true">2</i>Mes informations
        </span>
      </div>
      <div className="auth-page-heading">
        <span className="auth-eyebrow">REJOIGNEZ EMAD AGRI</span>
        <h1 ref={heading} tabIndex={-1}>
          {step === 1 ? "Votre place est ici." : "Faisons connaissance."}
        </h1>
        <p>
          {step === 1
            ? "Choisissez le profil qui correspond à votre activité."
            : "Quelques informations pour préparer votre compte."}
        </p>
      </div>
      <PrototypeNotice />
      <form ref={form} onSubmit={submit} noValidate className="auth-form" aria-label="Inscription">
        {step === 1 ? (
          <fieldset className="auth-account-types">
            <legend>Quel est votre profil ?</legend>
            {accountTypes.map(({ id, title, description, icon: Icon }) => (
              <label
                key={id}
                className={`auth-account-option ${values.accountType === id ? "selected" : ""}`}
              >
                <input
                  type="radio"
                  name="accountType"
                  value={id}
                  checked={values.accountType === id}
                  onChange={() => update("accountType", id as PublicAccountType)}
                />
                <span className="auth-account-icon">
                  <Icon size={25} aria-hidden="true" />
                </span>
                <span className="auth-account-copy">
                  <strong>{title}</strong>
                  <span>{description}</span>
                </span>
                <span className="auth-account-check" aria-hidden="true">
                  {values.accountType === id && <Check size={14} />}
                </span>
              </label>
            ))}
          </fieldset>
        ) : (
          <>
            <div className="auth-selected-account">
              <span>
                <account.icon size={20} aria-hidden="true" />
                {account.title}
              </span>
              <button type="button" onClick={() => goTo(1)}>
                Modifier
              </button>
            </div>
            <AuthField
              id="register-fullName"
              name="fullName"
              label="Nom complet"
              autoComplete="name"
              required
              maxLength={100}
              placeholder="Ex. Fatou Ndiaye"
              value={values.fullName}
              error={errors.fullName}
              onChange={(event) => update("fullName", event.target.value)}
            />
            {values.accountType === "buyer_business" && (
              <AuthField
                id="register-company"
                name="company"
                label="Nom de la structure"
                autoComplete="organization"
                required
                maxLength={150}
                placeholder="Commerce, restaurant, entreprise…"
                value={values.company}
                error={errors.company}
                onChange={(event) => update("company", event.target.value)}
              />
            )}
            <PhoneField
              id="register-phone"
              name="phone"
              label="Numéro de téléphone"
              required
              value={values.phone}
              error={errors.phone}
              onChange={(event) => update("phone", event.target.value)}
            />
            <PasswordField
              id="register-password"
              name="password"
              label="Mot de passe"
              autoComplete="new-password"
              required
              hint="12 caractères minimum. Une phrase facile à retenir peut vous aider."
              placeholder="Choisissez un mot de passe"
              value={values.password}
              error={errors.password}
              onChange={(event) => update("password", event.target.value)}
            />
            <PasswordField
              id="register-confirmation"
              name="confirmation"
              label="Confirmer le mot de passe"
              autoComplete="new-password"
              required
              placeholder="Saisissez-le une seconde fois"
              value={values.confirmation}
              error={errors.confirmation}
              onChange={(event) => update("confirmation", event.target.value)}
            />
            <p className="auth-account-validation">
              EMAD AGRI pourra vérifier votre profil avant l’activation du compte.
            </p>
          </>
        )}
        {submitted && (
          <SubmissionNotice>
            La création de compte n’est pas encore activée. Aucun compte n’a été créé et aucune
            information n’a été envoyée.
          </SubmissionNotice>
        )}
        <Button type="submit" variant="accent" className="auth-submit">
          {step === 1 ? (
            "Continuer"
          ) : (
            <>
              <UserRoundPlus size={19} aria-hidden="true" />
              Créer mon compte
            </>
          )}
        </Button>
        {step === 2 && (
          <button type="button" className="auth-back-step" onClick={() => goTo(1)}>
            Revenir au choix du profil
          </button>
        )}
      </form>
      <p className="auth-switch">
        Vous avez déjà un compte ? <Link href="/connexion">Se connecter</Link>
      </p>
    </>
  );
}
