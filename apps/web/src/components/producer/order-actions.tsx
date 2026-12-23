"use client";
import { useRef, useState } from "react";
import type { DemoOrder } from "@/lib/buyer/types";
import {
  changeProducerOrder,
  nextProducerAction,
  producerActions,
  ProducerOrderError,
  type ProducerAction,
} from "@/lib/producer/orders";
import { orderVersion } from "@/lib/orders/workflow";
import { useOnline } from "@/hooks/use-online";
import { Button } from "@/components/ui/button";
import { money, number } from "@/lib/utils";

export function ProducerOrderActions({
  order,
  refresh,
}: {
  order: DemoOrder;
  refresh: () => Promise<void>;
}) {
  const [plan, setPlan] = useState<{
    id: string;
    action: ProducerAction;
    expectedVersion: number;
  }>();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const noteInput = useRef<HTMLTextAreaElement>(null);
  const online = useOnline();
  const next = nextProducerAction(order);
  function prepare(action: ProducerAction) {
    setPlan({ id: crypto.randomUUID(), action, expectedVersion: orderVersion(order) });
    setNote("");
    setError("");
    setMessage("");
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "center" });
    });
  }
  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plan || busy) return;
    if (plan.action === "decline" && note.trim().length < 5) {
      setError("Indiquez un motif de refus d’au moins 5 caractères.");
      noteInput.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      await changeProducerOrder({ ...plan, orderId: order.id, note });
      await refresh();
      setMessage(
        plan.action === "confirm"
          ? "Commande confirmée dans la démonstration."
          : plan.action === "prepare"
            ? "Préparation démarrée dans la démonstration."
            : plan.action === "ready"
              ? "Commande marquée prête dans la démonstration."
              : "Commande refusée. Sa réservation locale a été libérée.",
      );
      setPlan(undefined);
      setNote("");
    } catch (error) {
      setError(
        error instanceof ProducerOrderError
          ? error.message
          : "La mise à jour n’a pas été enregistrée. Réessayez.",
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="producer-action-panel" aria-label="Traitement de la commande">
      {message && (
        <p className="producer-update-result" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="buyer-error" role="alert">
          {error}
        </p>
      )}
      {plan ? (
        <form onSubmit={confirm} noValidate>
          <h2 ref={heading} tabIndex={-1}>
            {producerActions[plan.action].title}
          </h2>
          <p>{producerActions[plan.action].description}</p>
          <div className="producer-action-recap">
            <strong>
              {number(order.quantityKg)} kg de {order.product.product.toLowerCase()}
            </strong>
            <span>{money(order.productsTotalXof)} · hors transport</span>
          </div>
          <div className="buyer-field">
            <label htmlFor="producer-order-note">
              {plan.action === "decline"
                ? "Motif du refus"
                : "Précision pour le suivi (facultatif)"}
            </label>
            <textarea
              ref={noteInput}
              id="producer-order-note"
              rows={3}
              maxLength={500}
              required={plan.action === "decline"}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                setError("");
              }}
              placeholder={
                plan.action === "decline"
                  ? "Expliquez pourquoi vous ne pouvez pas accepter."
                  : "Ex. Tri et conditionnement en cours"
              }
              aria-describedby="producer-note-hint"
              disabled={busy}
            />
            <p className="buyer-field-hint" id="producer-note-hint">
              Visible dans le suivi acheteur de démonstration.
            </p>
          </div>
          <Button
            type="submit"
            variant={plan.action === "decline" ? "outline" : "accent"}
            disabled={busy || !online}
            aria-busy={busy}
            className={`producer-main-action ${plan.action === "decline" ? "producer-refusal" : ""}`}
          >
            {busy ? "Enregistrement…" : producerActions[plan.action].confirm}
          </Button>
          <button
            className="producer-back-action"
            type="button"
            disabled={busy}
            onClick={() => {
              setPlan(undefined);
              setError("");
            }}
          >
            Fermer le récapitulatif
          </button>
        </form>
      ) : next ? (
        <>
          <h2>Prochaine étape</h2>
          <p>
            {order.status === "reserved"
              ? "Vérifiez le lot, la quantité et la récupération avant d’accepter."
              : order.status === "confirmed"
                ? "La commande est acceptée. Vous pouvez commencer à préparer les produits."
                : "Quand toute la quantité est préparée, indiquez que la commande est prête."}
          </p>
          <Button
            type="button"
            variant="accent"
            className="producer-main-action"
            disabled={!online}
            onClick={() => prepare(next)}
          >
            {producerActions[next].label}
          </Button>
          {order.status === "reserved" && (
            <button
              className="producer-refuse-trigger"
              type="button"
              disabled={!online}
              onClick={() => prepare("decline")}
            >
              Refuser la commande
            </button>
          )}
        </>
      ) : (
        <>
          <h2>{order.status === "ready" ? "Préparation terminée" : "Commande annulée"}</h2>
          <p>
            {order.status === "ready"
              ? "La quantité reste réservée. La remise, le transport et le règlement ne sont pas enregistrés dans cet écran."
              : "Cette commande ne peut plus être confirmée ni préparée."}
          </p>
        </>
      )}
      {!online && <p className="buyer-field-error">Reconnectez-vous pour modifier la commande.</p>}
      <p className="producer-action-note">
        Mise à jour locale uniquement. Aucun message réel n’est envoyé.
      </p>
    </section>
  );
}
