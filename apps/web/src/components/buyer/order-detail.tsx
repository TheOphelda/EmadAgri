"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { useOnline } from "@/hooks/use-online";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { BuyerRuleError, cancelDemoOrder } from "@/lib/buyer/orders";
import { demoBuyerId } from "@/lib/buyer/types";
import { money, number } from "@/lib/utils";
import { orderDate, OrderProduct, OrderStatus } from "./order-common";
import { OrderTimeline } from "@/components/orders/order-timeline";
import { FulfillmentPanel } from "@/components/orders/fulfillment-panel";
import { hasFulfillment } from "@/lib/orders/fulfillment";
import { PaymentPanel } from "@/components/orders/payment-panel";
import { canTrackPayments, paymentSummary } from "@/lib/orders/payments";

export function OrderDetail({ id }: { id: string }) {
  const { orders, loaded, error: storageError, refresh } = useDemoStock();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cancelled, setCancelled] = useState(false);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const online = useOnline();
  const order = orders.find((item) => item.id === id && item.buyerId === demoBuyerId);
  function askCancel() {
    setConfirming(true);
    requestAnimationFrame(() => {
      confirmationHeading.current?.focus();
      confirmationHeading.current?.scrollIntoView({ block: "center" });
    });
  }
  async function cancel() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await cancelDemoOrder(id);
      await refresh();
      setConfirming(false);
      setCancelled(true);
    } catch (error) {
      setError(
        error instanceof BuyerRuleError
          ? error.message
          : "L’annulation n’a pas été enregistrée. Votre réservation reste inchangée.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!loaded || storageError)
    return (
      <div className="page-content buyer-page">
        <StockState error={storageError} retry={refresh} />
      </div>
    );
  if (!order)
    return (
      <div className="page-content buyer-page">
        <div className="buyer-empty">
          <h1>Commande introuvable</h1>
          <p>Cette commande n’est pas disponible sur cet appareil.</p>
          <Button asChild variant="outline">
            <Link href="/commandes">Mes commandes</Link>
          </Button>
        </div>
      </div>
    );
  return (
    <div className="page-content buyer-page order-detail-page">
      <Link className="back-link" href="/commandes">
        Retour à mes commandes
      </Link>
      <div className="buyer-order-heading">
        <div>
          <p className="buyer-overline">COMMANDE DE DÉMONSTRATION</p>
          <h1>{order.reference}</h1>
          <p>Créée le {orderDate(order.createdAt)}</p>
        </div>
        <OrderStatus status={order.status} mode={order.mode} />
      </div>
      {cancelled && (
        <p role="status" className="buyer-cancel-result">
          Réservation annulée. Les {number(order.quantityKg)} kg ont été restitués au disponible de
          démonstration.
        </p>
      )}
      <div className="buyer-checkout-grid">
        <div className="buyer-checkout-main">
          <OrderProduct product={order.product} quantityKg={order.quantityKg} />
          {hasFulfillment(order) && (
            <FulfillmentPanel key={order.id} order={order} role="buyer" refresh={refresh} />
          )}
          {canTrackPayments(order) && (
            <PaymentPanel
              key={`payments-${order.id}`}
              order={order}
              role="buyer"
              refresh={refresh}
            />
          )}
          {!order.stockOutAt && (
            <section className="buyer-order-section">
              <h2>
                {
                  {
                    reserved: "Votre quantité est réservée en démo",
                    confirmed: "Commande confirmée par le producteur",
                    preparing: "Votre commande est en préparation",
                    ready:
                      order.mode === "pickup"
                        ? "Commande prête pour retrait"
                        : "Commande prête pour collecte",
                    cancelled: "Cette réservation est annulée",
                    awaiting_receipt: "Remise en attente de votre confirmation",
                    in_delivery: "Votre commande est en livraison",
                    delivered:
                      order.mode === "pickup" ? "Retrait confirmé" : "Livraison réceptionnée",
                  }[order.status]
                }
              </h2>
              <p>
                {
                  {
                    reserved:
                      "La quantité est déduite du disponible local du lot. Aucun producteur n’a reçu de demande et aucun paiement n’a été effectué.",
                    confirmed:
                      "Le producteur de démonstration a accepté la commande. La quantité reste réservée.",
                    preparing:
                      "Le producteur prépare les produits dans la démonstration. Le stock reste réservé ; les règlements sont suivis séparément.",
                    ready:
                      "Les produits sont préparés. Le retrait ou le départ doit encore être enregistré.",
                    awaiting_receipt:
                      "Le producteur a enregistré la remise dans la démonstration. Confirmez uniquement si vous avez reçu toute la quantité.",
                    in_delivery:
                      "Le départ est enregistré dans la démonstration. La confirmation de réception est attendue.",
                    delivered:
                      "Votre réception est confirmée. Les versements et leur constat sont suivis séparément.",
                    cancelled:
                      "La quantité réservée par cette commande a été libérée. Les autres réservations du lot sont conservées.",
                  }[order.status]
                }
              </p>
              {order.cancellationReason && <p>Motif : {order.cancellationReason}</p>}
              {order.cancelledAt && (
                <p className="buyer-order-date">Annulée le {orderDate(order.cancelledAt)}</p>
              )}
            </section>
          )}
          {!hasFulfillment(order) && (
            <section className="buyer-order-section">
              <h2>
                {order.mode === "pickup" ? "Retrait chez le producteur" : "Livraison demandée"}
              </h2>
              <p>
                {order.mode === "pickup"
                  ? `${order.product.town}, ${order.product.region}. Le point exact et le créneau restent à convenir.`
                  : order.address}
              </p>
              {order.mode === "delivery_request" && (
                <p>Disponibilité et tarif à confirmer. Aucun transport n’est réservé.</p>
              )}
            </section>
          )}
          {order.note && (
            <section className="buyer-order-section">
              <h2>Votre précision</h2>
              <p>{order.note}</p>
            </section>
          )}
          <section className="buyer-order-section">
            <h2>Historique</h2>
            <OrderTimeline order={order} />
          </section>
        </div>
        <aside className="buyer-summary">
          <h2>Montant de la commande</h2>
          <dl>
            <div>
              <dt>
                {number(order.quantityKg)} kg × {money(order.pricePerKg)}
              </dt>
              <dd>{money(order.productsTotalXof)}</dd>
            </div>
            <div>
              <dt>Transport</dt>
              <dd>
                {order.deliveryPlan
                  ? money(order.deliveryPlan.costXof)
                  : order.mode === "pickup"
                    ? "Retrait sur place"
                    : "À confirmer"}
              </dd>
            </div>
            <div className="buyer-total">
              <dt>
                {order.deliveryPlan
                  ? order.deliveryPlan.status === "accepted"
                    ? "Montant prévu"
                    : "Montant proposé"
                  : "Montant des produits"}
              </dt>
              <dd>{money(order.productsTotalXof + (order.deliveryPlan?.costXof ?? 0))}</dd>
            </div>
          </dl>
          <p className="buyer-field-hint">
            {order.payments?.length
              ? `Confirmé en démo : ${money(paymentSummary(order).confirmed)}. Consultez le suivi des règlements.`
              : order.deliveryPlan
                ? order.deliveryPlan.status === "accepted"
                  ? "Frais de livraison acceptés. Aucun règlement enregistré."
                  : "Frais de livraison soumis à accord. Aucun règlement enregistré."
                : "Hors transport. Aucun règlement enregistré."}
          </p>
          <Link href="/catalogue" className="buyer-return-market">
            Revenir au marché
          </Link>
        </aside>
      </div>
      {order.status === "reserved" && (
        <section className="buyer-cancel-section">
          <p>
            Cette réservation de démonstration reste active jusqu’à son annulation ou la
            réinitialisation des stocks.
          </p>
          {error && (
            <p role="alert" className="buyer-error">
              {error}
            </p>
          )}
          {confirming ? (
            <div className="buyer-cancel-confirm">
              <h2 ref={confirmationHeading} tabIndex={-1}>
                Annuler cette réservation ?
              </h2>
              <p>
                Les {number(order.quantityKg)} kg réservés par cette commande seront remis à
                disposition. Les autres commandes ne seront pas modifiées.
              </p>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setConfirming(false)}
                >
                  Garder ma réservation
                </Button>
                <button
                  type="button"
                  className="buyer-danger-button"
                  disabled={busy || !online}
                  onClick={cancel}
                >
                  {busy ? "Annulation…" : "Confirmer l’annulation"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="buyer-cancel-trigger"
              disabled={!online}
              onClick={askCancel}
            >
              Annuler la réservation
            </button>
          )}
          {!online && <p className="buyer-field-error">Reconnectez-vous pour annuler.</p>}
        </section>
      )}
      {["confirmed", "preparing", "ready"].includes(order.status) && (
        <p className="buyer-local-note">
          La commande a été acceptée. Une demande d’annulation à ce stade doit être traitée avec
          EMAD AGRI ; elle n’est pas activée dans ce prototype.
        </p>
      )}
    </div>
  );
}
