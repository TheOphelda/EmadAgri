"use client";
import { useRef, useState } from "react";
import type { DemoOrder } from "@/lib/buyer/types";
import { orderVersion } from "@/lib/orders/workflow";
import {
  actionTitles,
  FulfillmentError,
  transportDate,
  updateFulfillment,
  type FulfillmentAction,
} from "@/lib/orders/fulfillment";
import { useOnline } from "@/hooks/use-online";
import { Button } from "@/components/ui/button";
import { money, number } from "@/lib/utils";
import { orderDate } from "@/components/buyer/order-common";
import { transportHasPayments } from "@/lib/orders/payments";

export function FulfillmentPanel({
  order,
  role,
  refresh,
}: {
  order: DemoOrder;
  role: "buyer" | "producer";
  refresh: () => Promise<void>;
}) {
  const [action, setAction] = useState<{ id: string; name: FulfillmentAction; version: number }>();
  const [organizer, setOrganizer] = useState<"producer" | "partner">("producer");
  const [carrier, setCarrier] = useState("");
  const [cost, setCost] = useState("");
  const [plannedAt, setPlannedAt] = useState("");
  const [point, setPoint] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState<{ text: string; version: number }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const online = useOnline();
  const delivery = order.mode === "delivery_request";
  const plan = order.deliveryPlan;
  const idPrefix = `fulfillment-${role}`;
  function prepare(name: FulfillmentAction) {
    setAction({ name, id: crypto.randomUUID(), version: orderVersion(order) });
    setError("");
    setMessage(undefined);
    setOrganizer(plan?.organizer ?? "producer");
    setCarrier(plan?.carrierName ?? "");
    setCost(plan ? String(plan.costXof) : "");
    setPlannedAt(plan?.plannedAtLocal ?? "");
    setPoint(order.pickupPoint ?? "");
    setReference("");
    setNote("");
    setAcknowledged(false);
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "center" });
    });
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || busy) return;
    setBusy(true);
    setError("");
    try {
      await updateFulfillment({
        id: action.id,
        orderId: order.id,
        expectedVersion: action.version,
        action: action.name,
        role,
        note,
        organizer,
        carrierName: carrier,
        cost,
        plannedAtLocal: plannedAt,
        pickupPoint: point,
        reference,
        acknowledged,
      });
      await refresh();
      setAction(undefined);
      setMessage({
        version: action.version + 1,
        text: {
          propose: "Proposition enregistrée. L’accord de l’acheteur est attendu.",
          approve: "Organisation et frais acceptés dans la démonstration.",
          request_change: "Demande de modification enregistrée. Le départ reste bloqué.",
          handover: "Remise enregistrée. La sortie de stock a été comptabilisée une seule fois.",
          dispatch: "Départ enregistré. La réception par l’acheteur est attendue.",
          receive:
            "Réception confirmée dans la démonstration. Consultez le suivi des règlements séparément.",
        }[action.name],
      });
    } catch (error) {
      setError(
        error instanceof FulfillmentError
          ? error.message
          : "Cette étape n’a pas été enregistrée. Réessayez.",
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="fulfillment-panel"
      aria-label={delivery ? "Suivi de la livraison" : "Suivi du retrait"}
    >
      {message && message.version === orderVersion(order) && (
        <p className="fulfillment-result" role="status">
          {message.text}
        </p>
      )}
      {error && (
        <p className="buyer-error" role="alert">
          {error}
        </p>
      )}
      {action ? (
        <form onSubmit={submit} noValidate>
          <h2 ref={heading} tabIndex={-1}>
            {actionTitles[action.name]}
          </h2>
          <p className="fulfillment-form-summary">
            {number(order.quantityKg)} kg de {order.product.product.toLowerCase()} ·{" "}
            {order.reference}
          </p>
          {action.name === "propose" && (
            <>
              <p>
                La proposition sera visible par l’acheteur. Son accord est nécessaire avant le
                départ.
              </p>
              <div className="buyer-field">
                <label htmlFor={`${idPrefix}-organizer`}>Organisation du transport</label>
                <select
                  id={`${idPrefix}-organizer`}
                  value={organizer}
                  onChange={(event) => setOrganizer(event.target.value as "producer" | "partner")}
                >
                  <option value="producer">Livraison par le producteur</option>
                  <option value="partner">Transporteur partenaire</option>
                </select>
              </div>
              {organizer === "partner" && (
                <div className="buyer-field">
                  <label htmlFor={`${idPrefix}-carrier`}>Responsable du transport</label>
                  <input
                    id={`${idPrefix}-carrier`}
                    value={carrier}
                    maxLength={120}
                    onChange={(event) => setCarrier(event.target.value)}
                    placeholder="Nom du transporteur de démonstration"
                  />
                </div>
              )}
              <div className="buyer-field">
                <label htmlFor={`${idPrefix}-cost`}>Frais de livraison (FCFA)</label>
                <input
                  id={`${idPrefix}-cost`}
                  type="text"
                  inputMode="numeric"
                  maxLength={9}
                  value={cost}
                  onChange={(event) => setCost(event.target.value)}
                  placeholder="Ex. 2500"
                />
                <p className="buyer-field-hint">
                  Indiquez 0 si la livraison est offerte. Ces frais sont séparés du montant des
                  produits.
                </p>
              </div>
              <div className="buyer-field">
                <label htmlFor={`${idPrefix}-planned`}>
                  Créneau prévu <span>(facultatif)</span>
                </label>
                <input
                  id={`${idPrefix}-planned`}
                  type="datetime-local"
                  value={plannedAt}
                  onChange={(event) => setPlannedAt(event.target.value)}
                />
                <p className="buyer-field-hint">
                  Heure du Sénégal. Créneau indicatif à convenir avec l’acheteur.
                </p>
              </div>
              <p className="fulfillment-destination">
                <strong>Destination souhaitée</strong>
                {order.address}
              </p>
            </>
          )}
          {action.name === "approve" && (
            <div className="fulfillment-approval">
              <p>{plan?.carrierName}</p>
              <strong>{money(plan?.costXof ?? 0)} de transport</strong>
              <p>
                Montant des produits : {money(order.productsTotalXof)}.<br />
                Montant prévu : {money(order.productsTotalXof + (plan?.costXof ?? 0))}.
              </p>
              <p>Accepter ne déclenche aucun paiement.</p>
            </div>
          )}
          {action.name === "handover" && (
            <>
              <p>
                À enregistrer une fois les produits effectivement remis au retrait. La confirmation
                de réception par l’acheteur restera distincte.
              </p>
              <div className="buyer-field">
                <label htmlFor={`${idPrefix}-point`}>Lieu de remise</label>
                <input
                  id={`${idPrefix}-point`}
                  value={point}
                  maxLength={200}
                  onChange={(event) => setPoint(event.target.value)}
                  placeholder={`Ex. ${order.product.town}, magasin de démonstration`}
                />
              </div>
            </>
          )}
          {(action.name === "handover" || action.name === "dispatch") && (
            <>
              <div className="buyer-field">
                <label htmlFor={`${idPrefix}-reference`}>
                  Référence du bon de remise <span>(facultatif)</span>
                </label>
                <input
                  id={`${idPrefix}-reference`}
                  maxLength={120}
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Ex. Bon de démonstration n° 12"
                />
              </div>
              <p className="fulfillment-impact">
                Sortie de {number(order.quantityKg)} kg du stock physique et des réservations. Le
                disponible ne sera pas déduit une seconde fois.
              </p>
            </>
          )}
          <div className="buyer-field">
            <label htmlFor={`${idPrefix}-note`}>
              {action.name === "request_change"
                ? "Modification souhaitée"
                : "Précision pour le suivi (facultatif)"}
            </label>
            <textarea
              id={`${idPrefix}-note`}
              rows={3}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={
                action.name === "request_change"
                  ? "Ex. Revoir le créneau ou les frais de livraison"
                  : "Information utile, visible dans les deux espaces"
              }
            />
          </div>
          {["handover", "dispatch", "receive"].includes(action.name) && (
            <label className="fulfillment-check">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.target.checked)}
              />
              <span>
                {action.name === "receive"
                  ? `J’ai reçu la totalité des ${number(order.quantityKg)} kg commandés.`
                  : action.name === "handover"
                    ? `Les ${number(order.quantityKg)} kg ont été remis au retrait.`
                    : `Les ${number(order.quantityKg)} kg ont été confiés au transport indiqué.`}
              </span>
            </label>
          )}
          {action.name === "receive" && (
            <p className="buyer-field-hint">
              Ne confirmez pas si la quantité reçue est incomplète. La réception ne vaut pas
              règlement.
            </p>
          )}
          <Button
            type="submit"
            variant="accent"
            className="fulfillment-primary"
            disabled={busy || !online}
            aria-busy={busy}
          >
            {busy
              ? "Enregistrement…"
              : action.name === "propose"
                ? "Soumettre la proposition"
                : action.name === "approve"
                  ? "Confirmer mon accord"
                  : action.name === "request_change"
                    ? "Envoyer la demande en démo"
                    : action.name === "receive"
                      ? "Confirmer ma réception"
                      : action.name === "handover"
                        ? "Confirmer la remise"
                        : "Confirmer le départ"}
          </Button>
          <button
            type="button"
            className="fulfillment-secondary"
            disabled={busy}
            onClick={() => {
              setAction(undefined);
              setError("");
            }}
          >
            Fermer le récapitulatif
          </button>
        </form>
      ) : (
        <>
          <h2>
            {order.status === "delivered"
              ? delivery
                ? "Livraison réceptionnée"
                : "Retrait réceptionné"
              : delivery
                ? "Livraison"
                : "Retrait"}
          </h2>
          <div className="fulfillment-route">
            <span>
              {order.product.town}, {order.product.region}
            </span>
            <strong>
              {delivery ? order.address : (order.pickupPoint ?? "Point de retrait à convenir")}
            </strong>
          </div>
          {plan && (
            <dl className="fulfillment-facts">
              <div>
                <dt>Responsable du transport</dt>
                <dd>{plan.carrierName}</dd>
              </div>
              <div>
                <dt>Frais de livraison</dt>
                <dd>{money(plan.costXof)}</dd>
              </div>
              <div>
                <dt>Accord acheteur</dt>
                <dd>
                  {plan.status === "accepted"
                    ? "Accepté"
                    : plan.status === "changes_requested"
                      ? "Modification demandée"
                      : "En attente"}
                </dd>
              </div>
              {plan.plannedAtLocal && (
                <div>
                  <dt>Créneau prévu · Sénégal</dt>
                  <dd>{transportDate(plan.plannedAtLocal)}</dd>
                </div>
              )}
            </dl>
          )}
          {plan?.changeReason && (
            <p className="fulfillment-change-reason">Demande de l’acheteur : {plan.changeReason}</p>
          )}
          {order.stockOutAt && (
            <p className="fulfillment-time">
              {delivery ? "Départ enregistré" : "Remise enregistrée"} le{" "}
              {orderDate(order.stockOutAt)}.
            </p>
          )}
          {order.handoverReference && (
            <p className="buyer-field-hint">Référence de remise : {order.handoverReference}</p>
          )}
          {order.receivedAt && (
            <p className="fulfillment-time">
              Réception confirmée le {orderDate(order.receivedAt)}.
            </p>
          )}
          {role === "producer" &&
            order.status === "ready" &&
            (!delivery ? (
              <Button
                type="button"
                variant="accent"
                className="fulfillment-primary"
                disabled={!online}
                onClick={() => prepare("handover")}
              >
                Enregistrer le retrait
              </Button>
            ) : !plan || plan.status === "changes_requested" ? (
              <Button
                type="button"
                variant="accent"
                className="fulfillment-primary"
                disabled={!online}
                onClick={() => prepare("propose")}
              >
                {plan ? "Revoir la proposition" : "Proposer une livraison"}
              </Button>
            ) : plan.status === "accepted" ? (
              <>
                <Button
                  type="button"
                  variant="accent"
                  className="fulfillment-primary"
                  disabled={!online}
                  onClick={() => prepare("dispatch")}
                >
                  Enregistrer le départ
                </Button>
                <button
                  type="button"
                  className="fulfillment-secondary"
                  disabled={!online || transportHasPayments(order)}
                  onClick={() => prepare("propose")}
                >
                  Modifier l’organisation
                </button>
                <p className="buyer-field-hint">
                  {transportHasPayments(order)
                    ? "Des règlements de transport existent. Contactez EMAD AGRI pour toute régularisation."
                    : "Toute modification demandera un nouvel accord de l’acheteur."}
                </p>
              </>
            ) : (
              <>
                <p className="fulfillment-waiting">
                  L’accord de l’acheteur est attendu avant le départ.
                </p>
                <button
                  type="button"
                  className="fulfillment-secondary"
                  disabled={!online}
                  onClick={() => prepare("propose")}
                >
                  Modifier la proposition
                </button>
              </>
            ))}
          {role === "buyer" &&
            order.status === "ready" &&
            (delivery ? (
              !plan ? (
                <p className="fulfillment-waiting">
                  Le producteur doit proposer l’organisation et les frais de livraison.
                </p>
              ) : plan.status === "pending" ? (
                <>
                  <Button
                    type="button"
                    variant="accent"
                    className="fulfillment-primary"
                    disabled={!online}
                    onClick={() => prepare("approve")}
                  >
                    Examiner la proposition
                  </Button>
                  <button
                    type="button"
                    className="fulfillment-secondary"
                    disabled={!online}
                    onClick={() => prepare("request_change")}
                  >
                    Demander une modification
                  </button>
                </>
              ) : plan.status === "accepted" ? (
                <>
                  <p className="fulfillment-waiting">
                    Vous avez accepté la proposition. Le départ n’est pas encore enregistré.
                  </p>
                  <button
                    type="button"
                    className="fulfillment-secondary"
                    disabled={!online || transportHasPayments(order)}
                    onClick={() => prepare("request_change")}
                  >
                    Demander une modification
                  </button>
                </>
              ) : (
                <p className="fulfillment-waiting">
                  Votre demande est enregistrée. Une nouvelle proposition du producteur est
                  attendue.
                </p>
              )
            ) : (
              <p className="fulfillment-waiting">
                Le producteur doit enregistrer la remise avant votre confirmation de réception.
              </p>
            ))}
          {role === "buyer" && ["awaiting_receipt", "in_delivery"].includes(order.status) && (
            <Button
              type="button"
              variant="accent"
              className="fulfillment-primary"
              disabled={!online}
              onClick={() => prepare("receive")}
            >
              Confirmer la réception
            </Button>
          )}
          {role === "producer" && ["awaiting_receipt", "in_delivery"].includes(order.status) && (
            <p className="fulfillment-waiting">
              La sortie de stock est enregistrée. La confirmation de réception par l’acheteur est
              attendue.
            </p>
          )}
          {order.status === "delivered" && (
            <p className="fulfillment-waiting">
              La réception est confirmée dans la démonstration. Les règlements sont suivis
              séparément.
            </p>
          )}
        </>
      )}
      {!online && (
        <p className="buyer-field-error">Reconnectez-vous pour enregistrer cette étape.</p>
      )}
      <p className="fulfillment-demo-note">
        Simulation locale. Aucun transport, message ou paiement réel n’est déclenché.
      </p>
    </section>
  );
}
