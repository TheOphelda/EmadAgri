"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight, MapPin, Pencil, UserRound } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { useOnline } from "@/hooks/use-online";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { AuthField, PhoneField } from "@/components/auth/auth-fields";
import { accountFor, accountRegions, validateAccount } from "@/lib/account/profile";
import { AccountError, saveAccount } from "@/lib/account/store";
import type { AccountErrors, AccountRecord, AccountRole, AccountValues } from "@/lib/account/types";

export function AccountPage({ role }: { role: AccountRole }) {
  const { accounts, loaded, error, refresh } = useDemoStock();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const online = useOnline();
  const account = accountFor(accounts, role);
  const base = role === "buyer" ? "/acheteur/profil" : "/profil";
  const initials = account.displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <div className="page-content account-page">
      <header className="account-heading">
        <p className="eyebrow">ESPACE {role === "producer" ? "PRODUCTEUR" : "ACHETEUR"}</p>
        <h1>Mon profil</h1>
        <p>Mes informations et les réglages de mon espace.</p>
      </header>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <>
          {!online && (
            <p className="account-notice">
              Hors connexion. Les modifications sont enregistrées uniquement sur cet appareil.
            </p>
          )}
          {message && (
            <p className="account-result" role="status">
              {message}
            </p>
          )}
          <section className="account-identity" aria-label="Mon profil local">
            <span className="account-avatar" aria-hidden="true">
              {initials || <UserRound size={25} />}
            </span>
            <div>
              <h2>{account.displayName}</h2>
              <p>
                {role === "producer"
                  ? "Producteur de démonstration"
                  : account.buyerType === "business"
                    ? "Acheteur professionnel · démonstration"
                    : "Acheteur particulier · démonstration"}
              </p>
              <span>
                <MapPin size={14} aria-hidden="true" />
                {[account.town, account.region].filter(Boolean).join(", ") ||
                  "Localité à renseigner"}
              </span>
            </div>
            {!editing && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(true);
                  setMessage("");
                }}
              >
                <Pencil size={16} aria-hidden="true" />
                Modifier mon profil
              </Button>
            )}
          </section>
          {editing ? (
            <AccountEditor
              role={role}
              record={account}
              refresh={refresh}
              done={(saved) => {
                setEditing(false);
                setMessage(
                  saved
                    ? "Profil enregistré sur cet appareil. Aucun compte serveur n’a été modifié."
                    : "",
                );
              }}
            />
          ) : (
            <section className="account-section" aria-labelledby="account-contact-title">
              <h2 id="account-contact-title">Mes coordonnées</h2>
              <dl className="account-facts">
                <div>
                  <dt>Téléphone de contact</dt>
                  <dd>{account.phone || "Non renseigné"}</dd>
                </div>
                <div>
                  <dt>E-mail</dt>
                  <dd>{account.email || "Non renseigné"}</dd>
                </div>
                <div>
                  <dt>{role === "buyer" ? "Adresse ou point de repère" : "Lieu de l’activité"}</dt>
                  <dd>{account.address || "Non renseigné"}</dd>
                </div>
                {account.organization && (
                  <div>
                    <dt>Structure</dt>
                    <dd>{account.organization}</dd>
                  </div>
                )}
              </dl>
              <p className="account-hint">
                Coordonnées déclaratives de démonstration. Aucun téléphone ni e-mail n’est vérifié.
              </p>
            </section>
          )}
          <section className="account-section">
            <h2>Mon compte</h2>
            <Link className="account-navigation-row" href={`${base}/parametres`}>
              <div>
                <strong>Préférences de l’application</strong>
                <span>Notifications et animations</span>
              </div>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <Link
              className="account-navigation-row"
              href={role === "buyer" ? "/acheteur/notifications" : "/notifications"}
            >
              <div>
                <strong>Mes notifications</strong>
                <span>Commandes et paiements</span>
              </div>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <Link
              className="account-navigation-row"
              href={role === "buyer" ? "/commandes/paiements" : "/producteur/commandes/paiements"}
            >
              <div>
                <strong>{role === "buyer" ? "Mes paiements" : "Mes règlements"}</strong>
                <span>Historique et montants à suivre</span>
              </div>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </section>
          <section className="account-section">
            <h2>Accès et sécurité</h2>
            <p>
              Vous utilisez un espace de démonstration. La connexion aux comptes réels, la
              modification des identifiants et la déconnexion sécurisée seront activées avec le
              service de comptes.
            </p>
            <div className="account-access-actions">
              <Button asChild variant="outline">
                <Link href="/connexion">Se connecter</Link>
              </Button>
              <Link href="/inscription">Créer un compte</Link>
              <Link href="/mot-de-passe-oublie">Récupérer l’accès</Link>
            </div>
          </section>
          {role === "producer" && (
            <section className="account-section">
              <h2>Mes outils</h2>
              <Link className="account-navigation-row" href="/mes-lots">
                <div>
                  <strong>Gérer mes brouillons</strong>
                  <span>Enregistrés sur ce navigateur</span>
                </div>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
              <Link className="account-agent-link" href="/agent">
                Ouvrir l’espace agent de démonstration
              </Link>
            </section>
          )}
        </>
      )}
      <p className="account-demo-note">
        Utilisez des informations fictives. Les profils locaux ne sont pas partagés entre téléphones
        et ne remplacent pas un compte authentifié.
      </p>
    </div>
  );
}

function AccountEditor({
  role,
  record,
  refresh,
  done,
}: {
  role: AccountRole;
  record: AccountRecord;
  refresh: () => Promise<void>;
  done: (saved: boolean) => void;
}) {
  const [values, setValues] = useState<AccountValues>(record);
  const [version, setVersion] = useState(record.version);
  const [errors, setErrors] = useState<AccountErrors>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  function update<K extends keyof AccountValues>(key: K, value: AccountValues[K]) {
    setValues((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: undefined }));
    setError("");
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const next = validateAccount(values, role);
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
      );
      return;
    }
    setBusy(true);
    try {
      await saveAccount(role, version, values);
      await refresh();
      done(true);
    } catch (err) {
      setError(
        err instanceof AccountError ? err.message : "Le profil n’a pas été enregistré. Réessayez.",
      );
    } finally {
      setBusy(false);
    }
  }
  const prefix = `account-${role}`;
  return (
    <section className="account-section">
      <h2>Modifier mes informations</h2>
      <p className="account-hint">
        Nom d’affichage et coordonnées locales. Les informations déjà enregistrées sur vos commandes
        et lots sont conservées.
      </p>
      {record.version !== version && (
        <div className="account-conflict" role="alert">
          <p>Ce profil a changé dans un autre onglet. Vos saisies sont conservées.</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setValues(record);
              setVersion(record.version);
              setErrors({});
              setError("");
            }}
          >
            Recharger les informations
          </button>
        </div>
      )}
      {error && (
        <p className="account-error" role="alert">
          {error}
        </p>
      )}
      <form ref={form} onSubmit={submit} noValidate className="account-form">
        <AuthField
          id={`${prefix}-name`}
          label="Nom d’affichage"
          value={values.displayName}
          maxLength={100}
          autoComplete="name"
          error={errors.displayName}
          onChange={(e) => update("displayName", e.target.value)}
        />
        {role === "buyer" && (
          <div className="account-field">
            <label htmlFor={`${prefix}-kind`}>Type d’acheteur</label>
            <select
              id={`${prefix}-kind`}
              value={values.buyerType}
              onChange={(e) => update("buyerType", e.target.value as AccountValues["buyerType"])}
            >
              <option value="individual">Particulier</option>
              <option value="business">Professionnel</option>
            </select>
          </div>
        )}
        {(role === "producer" || values.buyerType === "business") && (
          <AuthField
            id={`${prefix}-organization`}
            label={
              role === "buyer" ? "Nom de la structure" : "Structure ou coopérative (facultatif)"
            }
            value={values.organization}
            maxLength={150}
            autoComplete="organization"
            error={errors.organization}
            onChange={(e) => update("organization", e.target.value)}
          />
        )}
        <PhoneField
          id={`${prefix}-phone`}
          label="Téléphone de contact (facultatif)"
          value={values.phone}
          error={errors.phone}
          onChange={(e) => update("phone", e.target.value)}
        />
        <AuthField
          id={`${prefix}-email`}
          label="E-mail (facultatif)"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          value={values.email}
          error={errors.email}
          onChange={(e) => update("email", e.target.value)}
        />
        <div className="account-form-grid">
          <div className="account-field">
            <label htmlFor={`${prefix}-region`}>Région (facultatif)</label>
            <select
              id={`${prefix}-region`}
              value={values.region}
              onChange={(e) => update("region", e.target.value)}
            >
              <option value="">À renseigner</option>
              {accountRegions.map((region) => (
                <option key={region}>{region}</option>
              ))}
            </select>
          </div>
          <AuthField
            id={`${prefix}-town`}
            label="Localité (facultatif)"
            value={values.town}
            maxLength={100}
            autoComplete="address-level2"
            error={errors.town}
            onChange={(e) => update("town", e.target.value)}
          />
        </div>
        <div className="account-field">
          <label htmlFor={`${prefix}-address`}>
            {role === "buyer"
              ? "Adresse ou point de repère (facultatif)"
              : "Lieu de l’activité (facultatif)"}
          </label>
          <textarea
            id={`${prefix}-address`}
            value={values.address}
            maxLength={300}
            rows={3}
            autoComplete="street-address"
            onChange={(e) => update("address", e.target.value)}
            aria-invalid={Boolean(errors.address)}
          />
        </div>
        <div className="account-form-actions">
          <Button type="submit" variant="accent" disabled={busy} aria-busy={busy}>
            {busy ? "Enregistrement…" : "Enregistrer mon profil"}
          </Button>
          <button type="button" disabled={busy} onClick={() => done(false)}>
            Annuler les modifications
          </button>
        </div>
      </form>
    </section>
  );
}
