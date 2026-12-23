"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { accountFor } from "@/lib/account/profile";
import { AccountError, saveAccount } from "@/lib/account/store";
import type { AccountRecord, AccountRole, AccountValues } from "@/lib/account/types";

export function AccountSettings({ role }: { role: AccountRole }) {
  const { accounts, loaded, error, refresh } = useDemoStock();
  const account = accountFor(accounts, role);
  const base = role === "buyer" ? "/acheteur/profil" : "/profil";
  return (
    <div className="page-content account-page">
      <Link className="back-link" href={base}>
        Retour à mon profil
      </Link>
      <header className="account-heading">
        <p className="eyebrow">ESPACE {role === "buyer" ? "ACHETEUR" : "PRODUCTEUR"}</p>
        <h1>Paramètres du compte</h1>
        <p>Des préférences adaptées à votre usage sur cet appareil.</p>
      </header>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <PreferencesEditor role={role} record={account} refresh={refresh} base={base} />
      )}
    </div>
  );
}
function PreferencesEditor({
  role,
  record,
  refresh,
  base,
}: {
  role: AccountRole;
  record: AccountRecord;
  refresh: () => Promise<void>;
  base: string;
}) {
  const [values, setValues] = useState<AccountValues>(record);
  const [version, setVersion] = useState(record.version);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(false);
  const router = useRouter();
  async function save(reset = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await saveAccount(role, version, values, reset);
      await refresh();
      if (reset) router.push(base);
      else {
        setVersion(version + 1);
        setSaved(true);
      }
    } catch (err) {
      setError(
        err instanceof AccountError
          ? err.message
          : "Les préférences n’ont pas été enregistrées. Réessayez.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {record.version !== version && (
        <div className="account-conflict" role="alert">
          <p>
            Les informations du compte ont changé dans un autre onglet. Rechargez-les avant
            d’enregistrer.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setValues(record);
              setVersion(record.version);
              setError("");
              setSaved(false);
              setResetting(false);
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
      {saved && (
        <p className="account-result" role="status">
          Préférences enregistrées sur cet appareil.
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="account-preferences"
      >
        <section className="account-section">
          <h2>Notifications</h2>
          <p>
            Choisissez la vue affichée à l’ouverture de votre centre. Toutes les notifications
            restent disponibles et le compteur non lu conserve le même fonctionnement.
          </p>
          <fieldset className="account-radio-group">
            <legend>Vue à l’ouverture</legend>
            {[
              ["all", "Toutes les notifications"],
              ["unread", "Les notifications non lues"],
            ].map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="notificationView"
                  value={value}
                  checked={values.notificationView === value}
                  onChange={() => {
                    setValues((old) => ({
                      ...old,
                      notificationView: value as AccountValues["notificationView"],
                    }));
                    setSaved(false);
                  }}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <Link
            href={role === "buyer" ? "/acheteur/notifications" : "/notifications"}
            className="account-text-link"
          >
            Ouvrir mes notifications
          </Link>
        </section>
        <section className="account-section">
          <h2>Confort de navigation</h2>
          <label className="account-checkbox">
            <input
              type="checkbox"
              checked={values.reduceMotion}
              onChange={(event) => {
                setValues((old) => ({ ...old, reduceMotion: event.target.checked }));
                setSaved(false);
              }}
            />
            <span>
              <strong>Réduire les animations</strong>
              <span>Limiter les transitions et les mouvements dans mon espace.</span>
            </span>
          </label>
          <dl className="account-facts">
            <div>
              <dt>Langue de l’interface</dt>
              <dd>Français</dd>
            </div>
            <div>
              <dt>Devise</dt>
              <dd>Franc CFA · FCFA (XOF)</dd>
            </div>
          </dl>
        </section>
        <div className="account-form-actions">
          <Button type="submit" variant="accent" disabled={busy} aria-busy={busy}>
            {busy ? "Enregistrement…" : "Enregistrer les préférences"}
          </Button>
          <Link href={base}>Retour au profil</Link>
        </div>
      </form>
      <section className="account-section account-local-data">
        <h2>Profil sur cet appareil</h2>
        <p>
          Ces informations restent dans ce navigateur. La réinitialisation de ce profil efface ses
          coordonnées et restaure ses préférences de départ. Vos commandes, lots, règlements et
          lectures de notifications sont conservés.
        </p>
        {resetting ? (
          <div className="account-reset-confirm">
            <h3>Réinitialiser ce profil local ?</h3>
            <p>
              Cette action concerne uniquement le profil{" "}
              {role === "buyer" ? "acheteur" : "producteur"} de cet appareil. Elle ne supprime aucun
              compte réel.
            </p>
            <div className="account-form-actions">
              <button
                type="button"
                className="account-reset-button"
                disabled={busy}
                onClick={() => void save(true)}
              >
                Confirmer la réinitialisation du profil
              </button>
              <button type="button" disabled={busy} onClick={() => setResetting(false)}>
                Conserver mon profil
              </button>
            </div>
          </div>
        ) : (
          <button
            className="account-reset-button"
            type="button"
            onClick={() => {
              setResetting(true);
              setError("");
              setSaved(false);
            }}
          >
            Réinitialiser ce profil local
          </button>
        )}
      </section>
      <p className="account-demo-note">
        Les préférences sont locales à cet espace. Aucun mot de passe, code de validation ou moyen
        de paiement n’est enregistré dans le profil.
      </p>
    </>
  );
}
