"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, HardDrive, Info, Save } from "lucide-react";
import { Button } from "./ui/button";
import { getDraft, saveDraft, type LotDraft } from "@/lib/drafts";
import { products } from "@/lib/demo/lots";
import { number } from "@/lib/utils";

const initial: Omit<LotDraft, "id" | "updatedAt"> = {
  product: "Oignons",
  quantity: "",
  unit: "kg",
  price: "",
  town: "",
  region: "Thiès",
  notes: "",
};

export function LotForm({ draftId }: { draftId?: string }) {
  const [values, setValues] = useState(initial);
  const [id, setId] = useState(draftId);
  const [loading, setLoading] = useState(Boolean(draftId));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!draftId) return;
    let active = true;
    getDraft(draftId)
      .then((draft) => {
        if (!active) return;
        if (draft) setValues(draft);
        else setError("Ce brouillon est introuvable sur cet appareil.");
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setError(
            "Impossible d’ouvrir le stockage local. Réessayez dans un navigateur autorisant IndexedDB.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [draftId]);
  function update<K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) {
    setValues((old) => ({ ...old, [key]: value }));
    setSaved(false);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    const quantity = Number(values.quantity);
    const price = Number(values.price);
    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity > 1000000 ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !values.town.trim()
    ) {
      setError("Vérifiez la quantité, le prix et la localité.");
      setSaving(false);
      return;
    }
    try {
      const currentId = id ?? crypto.randomUUID();
      await saveDraft({
        ...values,
        town: values.town.trim(),
        id: currentId,
        updatedAt: new Date().toISOString(),
      });
      setId(currentId);
      setSaved(true);
    } catch {
      setError(
        "Le brouillon n’a pas été enregistré. Le stockage de cet appareil est indisponible ou plein. Conservez votre saisie et réessayez.",
      );
    } finally {
      setSaving(false);
    }
  }
  if (loading)
    return (
      <p role="status" className="loading-panel">
        Ouverture du brouillon…
      </p>
    );
  if (draftId && error && !values.quantity)
    return (
      <div role="alert" className="error-message">
        {error}
        <Link className="text-link block mt-3" href="/mes-lots">
          Retour à mes lots
        </Link>
      </div>
    );
  const kg = Number(values.quantity) * (values.unit === "t" ? 1000 : 1);
  return (
    <div className="form-layout">
      <form onSubmit={submit} className="lot-form">
        <section className="form-section">
          <div className="form-section-title">
            <span>
              <Info size={20} />
            </span>
            <h2>Votre récolte</h2>
          </div>
          <div className="form-field">
            <label htmlFor="product">Produit</label>
            <select
              id="product"
              value={values.product}
              onChange={(e) => update("product", e.target.value as typeof values.product)}
            >
              {products.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="form-two-columns">
            <div className="form-field">
              <label htmlFor="quantity">Quantité</label>
              <input
                id="quantity"
                required
                type="number"
                inputMode="decimal"
                min="0.001"
                max="1000000"
                step="0.001"
                placeholder="Ex. 2"
                value={values.quantity}
                onChange={(e) => update("quantity", e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="unit">Unité</label>
              <select
                id="unit"
                value={values.unit}
                onChange={(e) => update("unit", e.target.value as "kg" | "t")}
              >
                <option value="kg">Kilogramme (kg)</option>
                <option value="t">Tonne (t)</option>
              </select>
            </div>
          </div>
          {kg > 0 && Number.isFinite(kg) && (
            <p className="conversion-hint">Soit {number(kg)} kg déclarés</p>
          )}
          <div className="form-field">
            <label htmlFor="price">
              Prix souhaité par kg <span>(FCFA)</span>
            </label>
            <input
              id="price"
              required
              type="number"
              inputMode="numeric"
              min="1"
              max="10000000"
              step="1"
              placeholder="Ex. 350"
              value={values.price}
              onChange={(e) => update("price", e.target.value)}
            />
            <p className="field-hint">Prix indicatif à confirmer avant la vente.</p>
          </div>
        </section>
        <section className="form-section">
          <div className="form-section-title">
            <span>
              <HardDrive size={20} />
            </span>
            <h2>Où se trouve le lot ?</h2>
          </div>
          <div className="form-field">
            <label htmlFor="region">Région</label>
            <select
              id="region"
              value={values.region}
              onChange={(e) => update("region", e.target.value)}
            >
              {[
                "Dakar",
                "Diourbel",
                "Fatick",
                "Kaffrine",
                "Kaolack",
                "Kédougou",
                "Kolda",
                "Louga",
                "Matam",
                "Saint-Louis",
                "Sédhiou",
                "Tambacounda",
                "Thiès",
                "Ziguinchor",
              ].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="town">Localité</label>
            <input
              id="town"
              required
              maxLength={100}
              autoComplete="address-level2"
              placeholder="Ex. Mboro"
              value={values.town}
              onChange={(e) => update("town", e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="notes">
              Précisions <span>(facultatif)</span>
            </label>
            <textarea
              id="notes"
              rows={3}
              maxLength={1000}
              placeholder="Conditionnement, lieu de collecte…"
              value={values.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </div>
        </section>
        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}
        {saved && (
          <div role="status" className="success-message">
            <CheckCircle2 size={23} />
            <div>
              <strong>Brouillon enregistré sur cet appareil</strong>
              <p>Il n’est ni envoyé ni publié.</p>
              <Link href="/mes-lots" className="text-link">
                Voir mes brouillons
              </Link>
            </div>
          </div>
        )}
        <Button type="submit" variant="accent" className="w-full" disabled={saving}>
          <Save size={19} />
          {saving ? "Enregistrement…" : "Enregistrer le brouillon"}
        </Button>
        <p className="form-bottom-note">Vous pourrez reprendre ce brouillon depuis « Mes lots ».</p>
      </form>
      <aside className="form-help">
        <span className="status-badge pending">
          <HardDrive size={15} />
          Brouillon local
        </span>
        <h2>
          Une saisie simple,
          <br />
          même sur le terrain.
        </h2>
        <p>
          Enregistrez votre lot sur cet appareil. La déclaration au serveur et la vérification par
          un agent seront ajoutées avec les API.
        </p>
        <ul>
          <li>1 tonne correspond à 1 000 kg.</li>
          <li>Un lot déclaré n’est pas encore un stock vérifié.</li>
          <li>La suppression des données du navigateur efface les brouillons.</li>
        </ul>
        <p className="small-muted">Utilisez des données de test dans ce prototype.</p>
      </aside>
    </div>
  );
}
