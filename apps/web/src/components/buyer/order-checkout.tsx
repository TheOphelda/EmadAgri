"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StockState } from "@/components/stock-state";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { useOnline } from "@/hooks/use-online";
import {
  BuyerRuleError,
  createDemoOrder,
  quoteOrder,
  validateSelection,
  type SelectionErrors,
} from "@/lib/buyer/orders";
import type { DemoOrder, OrderCommand, OrderSelection } from "@/lib/buyer/types";
import { availableKg } from "@/lib/demo/lots";
import { money, number } from "@/lib/utils";
import { QuantityField } from "./quantity-field";
import { OrderProduct } from "./order-common";

type Review = {
  command: OrderCommand;
  product: DemoOrder["product"];
  quantityKg: number;
  productsTotalXof: number;
};

export function OrderCheckout({
  lotId,
  initialQuantity,
}: {
  lotId?: string;
  initialQuantity?: string;
}) {
  const { lots, loaded, error: storageError, refresh } = useDemoStock();
  const [selection, setSelection] = useState<OrderSelection>({
    quantity: initialQuantity ?? "",
    mode: "pickup",
    address: "",
    note: "",
  });
  const [errors, setErrors] = useState<SelectionErrors>({});
  const [review, setReview] = useState<Review>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const online = useOnline();
  const lot = lots.find((item) => item.id === lotId);
  function update<K extends keyof OrderSelection>(key: K, value: OrderSelection[K]) {
    setSelection((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: undefined }));
    setError("");
  }
  function focusHeading() {
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "start" });
    });
  }
  function prepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lot) return;
    setError("");
    const nextErrors = validateSelection(lot, selection);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      requestAnimationFrame(() =>
        form.current
          ?.querySelector<HTMLInputElement | HTMLTextAreaElement>("[aria-invalid='true']")
          ?.focus(),
      );
      return;
    }
    if (!navigator.onLine) {
      setError("Reconnectez-vous pour préparer votre réservation.");
      return;
    }
    try {
      const command = {
        ...selection,
        id: crypto.randomUUID(),
        lotId: lot.id,
        expectedVersion: lot.version,
        expectedPricePerKg: lot.pricePerKg,
      };
      const quote = quoteOrder(lot, command);
      setReview({ command, product: lot, ...quote });
      focusHeading();
    } catch (error) {
      setError(
        error instanceof BuyerRuleError ? error.message : "Impossible de préparer la commande.",
      );
    }
  }
  async function confirm() {
    if (!review || saving) return;
    setSaving(true);
    setError("");
    try {
      const order = await createDemoOrder(review.command);
      await refresh();
      router.replace(`/commandes/${order.id}`);
    } catch (error) {
      setError(
        error instanceof BuyerRuleError
          ? error.message
          : "La réservation n’a pas été enregistrée sur cet appareil. Réessayez.",
      );
      await refresh();
      setSaving(false);
    }
  }
  if (!loaded || storageError)
    return (
      <div className="page-content buyer-page">
        <StockState error={storageError} retry={refresh} />
      </div>
    );
  if (!lot || (!review && (lot.status !== "verified" || availableKg(lot) < lot.minimumKg)))
    return (
      <div className="page-content buyer-page">
        <div className="buyer-empty">
          <h1>Ce lot n’est pas disponible</h1>
          <p>Retrouvez les lots vérifiés actuellement proposés sur le marché.</p>
          <Button asChild>
            <Link href="/catalogue">Revenir au marché</Link>
          </Button>
        </div>
      </div>
    );
  const previewProductTotal = (() => {
    try {
      return quoteOrder(lot, {
        ...selection,
        id: "preview",
        lotId: lot.id,
        expectedVersion: lot.version,
        expectedPricePerKg: lot.pricePerKg,
      }).productsTotalXof;
    } catch {
      return undefined;
    }
  })();
  return (
    <div className="page-content buyer-page checkout-page">
      <Link href={`/catalogue/${lot.id}`} className="back-link">
        Retour au produit
      </Link>
      <div className="buyer-step-label" aria-label={review ? "Étape 2 sur 2" : "Étape 1 sur 2"}>
        <span aria-current={!review ? "step" : undefined}>1. Votre commande</span>
        <span aria-current={review ? "step" : undefined}>2. Vérification</span>
      </div>
      <div className="buyer-heading">
        <h1 ref={heading} tabIndex={-1}>
          {review ? "Vérifier la commande" : "Votre commande"}
        </h1>
        <p>
          {review
            ? "Vérifiez les quantités et le montant avant de confirmer."
            : "Choisissez la quantité et le mode de récupération."}
        </p>
      </div>
      <div className="buyer-checkout-grid">
        <div className="buyer-checkout-main">
          <OrderProduct product={review?.product ?? lot} />
          {error && (
            <div className="buyer-error" role="alert">
              {error}
            </div>
          )}
          {review ? (
            <>
              <dl className="buyer-review-data">
                <div>
                  <dt>Quantité</dt>
                  <dd>{number(review.quantityKg)} kg</dd>
                </div>
                <div>
                  <dt>Prix par kg</dt>
                  <dd>{money(review.command.expectedPricePerKg)}</dd>
                </div>
                <div>
                  <dt>Récupération</dt>
                  <dd>
                    {review.command.mode === "pickup"
                      ? "Retrait chez le producteur"
                      : "Livraison demandée"}
                  </dd>
                </div>
                {review.command.mode === "delivery_request" && (
                  <div className="buyer-full-row">
                    <dt>Lieu souhaité</dt>
                    <dd>{review.command.address}</dd>
                  </div>
                )}
                {review.command.note && (
                  <div className="buyer-full-row">
                    <dt>Précision pour le producteur</dt>
                    <dd>{review.command.note}</dd>
                  </div>
                )}
              </dl>
              <p className="buyer-review-help">
                {review.command.mode === "pickup"
                  ? `Retrait à ${lot.town}. Le point exact et le créneau seront à convenir avec le producteur.`
                  : "La disponibilité de la livraison et son tarif restent à confirmer. Aucun transport n’est réservé."}
              </p>
              <p className="buyer-local-note">
                Commande de démonstration. Aucun producteur ne sera contacté et aucun paiement ne
                sera effectué.
              </p>
            </>
          ) : (
            <form ref={form} id="checkout-form" noValidate onSubmit={prepare}>
              <QuantityField
                lot={lot}
                value={selection.quantity}
                onChange={(value) => update("quantity", value)}
                error={errors.quantity}
              />
              <fieldset className="buyer-collection">
                <legend>Récupération des produits</legend>
                <label className={selection.mode === "pickup" ? "selected" : ""}>
                  <input
                    type="radio"
                    name="collection"
                    value="pickup"
                    checked={selection.mode === "pickup"}
                    onChange={() => update("mode", "pickup")}
                  />
                  <span>
                    <strong>Retrait chez le producteur</strong>
                    <span>{lot.town} · point et créneau à convenir</span>
                  </span>
                </label>
                <label className={selection.mode === "delivery_request" ? "selected" : ""}>
                  <input
                    type="radio"
                    name="collection"
                    value="delivery_request"
                    checked={selection.mode === "delivery_request"}
                    onChange={() => update("mode", "delivery_request")}
                  />
                  <span>
                    <strong>Demander une livraison</strong>
                    <span>Disponibilité et tarif à confirmer</span>
                  </span>
                </label>
              </fieldset>
              {selection.mode === "delivery_request" && (
                <div className="buyer-field">
                  <label htmlFor="order-address">Lieu de livraison souhaité</label>
                  <textarea
                    id="order-address"
                    rows={3}
                    maxLength={300}
                    value={selection.address}
                    onChange={(event) => update("address", event.target.value)}
                    placeholder="Ex. Dakar, quartier et point de repère"
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={errors.address ? "address-error" : undefined}
                  />
                  {errors.address && (
                    <p id="address-error" className="buyer-field-error">
                      {errors.address}
                    </p>
                  )}
                </div>
              )}
              <details className="buyer-note">
                <summary>
                  Ajouter une précision <span>(facultatif)</span>
                </summary>
                <div className="buyer-field">
                  <label htmlFor="order-note">Votre précision</label>
                  <textarea
                    id="order-note"
                    rows={3}
                    maxLength={500}
                    value={selection.note}
                    onChange={(event) => update("note", event.target.value)}
                    placeholder="Conditionnement ou information utile au retrait"
                    aria-invalid={Boolean(errors.note)}
                    aria-describedby={errors.note ? "note-error" : undefined}
                  />
                  {errors.note && (
                    <p id="note-error" className="buyer-field-error">
                      {errors.note}
                    </p>
                  )}
                </div>
              </details>
            </form>
          )}
        </div>
        <aside className="buyer-summary" aria-label="Montant de la commande">
          <h2>Récapitulatif</h2>
          <dl>
            <div>
              <dt>Produits</dt>
              <dd>
                {(review?.productsTotalXof ?? previewProductTotal) !== undefined
                  ? money((review?.productsTotalXof ?? previewProductTotal)!)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Transport</dt>
              <dd>
                {(review?.command.mode ?? selection.mode) === "pickup"
                  ? "Retrait sur place"
                  : "À confirmer"}
              </dd>
            </div>
            <div className="buyer-total">
              <dt>Montant des produits</dt>
              <dd>
                {(review?.productsTotalXof ?? previewProductTotal) !== undefined
                  ? money((review?.productsTotalXof ?? previewProductTotal)!)
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="buyer-field-hint">Hors transport. Montant arrondi au franc CFA.</p>
          <div className="buyer-checkout-actions">
            {review ? (
              <>
                <Button
                  type="button"
                  variant="accent"
                  className="buyer-primary"
                  disabled={saving || !online}
                  aria-busy={saving}
                  onClick={confirm}
                >
                  {saving ? "Réservation…" : "Confirmer la réservation"}
                </Button>
                <button
                  type="button"
                  className="buyer-text-button"
                  disabled={saving}
                  onClick={() => {
                    setReview(undefined);
                    setError("");
                    focusHeading();
                  }}
                >
                  Modifier ma commande
                </button>
              </>
            ) : (
              <Button
                type="submit"
                form="checkout-form"
                variant="accent"
                className="buyer-primary"
                disabled={!online}
              >
                Continuer
              </Button>
            )}
            {!online && <p className="buyer-field-error">Reconnectez-vous pour réserver.</p>}
            <p className="buyer-action-note">
              {review
                ? "Réservation locale uniquement. Aucun achat réel."
                : "Aucun stock n’est réservé à cette étape."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
