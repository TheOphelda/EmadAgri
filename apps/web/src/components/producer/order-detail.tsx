"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { OrderProduct, OrderStatus, orderDate } from "@/components/buyer/order-common";
import { OrderTimeline } from "@/components/orders/order-timeline";
import { isProducerOrder } from "@/lib/producer/orders";
import { money, number } from "@/lib/utils";
import { ProducerOrderActions } from "./order-actions";
import { FulfillmentPanel } from "@/components/orders/fulfillment-panel";
import { hasFulfillment } from "@/lib/orders/fulfillment";
import { PaymentPanel } from "@/components/orders/payment-panel";
import { canTrackPayments } from "@/lib/orders/payments";

export function ProducerOrderDetail({ id }: { id: string }) {
  const { orders, lots, loaded, error, refresh } = useDemoStock();
  if (!loaded || error)
    return (
      <div className="page-content producer-orders-page">
        <StockState error={error} retry={refresh} />
      </div>
    );
  const order = orders.find((item) => item.id === id && isProducerOrder(item));
  if (!order)
    return (
      <div className="page-content producer-orders-page">
        <div className="producer-empty-orders">
          <h1>Commande indisponible</h1>
          <p>Cette commande ne fait pas partie de cet espace producteur de démonstration.</p>
          <Button asChild variant="outline">
            <Link href="/producteur/commandes">Commandes reçues</Link>
          </Button>
        </div>
      </div>
    );
  const lot = lots.find((item) => item.id === order.lotId);
  const index = ["awaiting_receipt", "in_delivery", "delivered"].includes(order.status)
    ? 4
    : ["reserved", "confirmed", "preparing", "ready"].indexOf(order.status);
  return (
    <div className="page-content producer-orders-page">
      <Link href="/producteur/commandes" className="back-link">
        Retour aux commandes reçues
      </Link>
      <div className="producer-order-detail-heading">
        <div>
          <p className="producer-overline">COMMANDE REÇUE · DÉMONSTRATION</p>
          <h1>{order.reference}</h1>
          <p>Créée le {orderDate(order.createdAt)}</p>
        </div>
        <OrderStatus status={order.status} producer mode={order.mode} />
      </div>
      {order.status !== "cancelled" && (
        <ol className="producer-order-progress" aria-label="Avancement de la commande">
          {["Demande reçue", "Confirmée", "En préparation", "Prête"].map((label, step) => (
            <li
              key={label}
              aria-current={index === step ? "step" : undefined}
              className={step <= index ? "reached" : ""}
            >
              <span aria-hidden="true">{step < index && <Check size={13} />}</span>
              <strong>{label}</strong>
            </li>
          ))}
        </ol>
      )}
      <div className="producer-order-detail-grid">
        <div className="producer-order-intro">
          <OrderProduct product={order.product} quantityKg={order.quantityKg} />
          <div className="producer-intro-summary">
            <strong>{money(order.productsTotalXof)}</strong>
            <span>
              {order.mode === "pickup"
                ? `Retrait à ${order.product.town}`
                : order.deliveryPlan
                  ? `Transport : ${money(order.deliveryPlan.costXof)} · ${order.deliveryPlan.status === "accepted" ? "accepté" : "à valider"}`
                  : "Livraison demandée · tarif à convenir"}
            </span>
          </div>
        </div>
        {hasFulfillment(order) ? (
          <FulfillmentPanel key={order.id} order={order} role="producer" refresh={refresh} />
        ) : (
          <ProducerOrderActions key={order.id} order={order} refresh={refresh} />
        )}
        <div className="producer-order-details-rest">
          {canTrackPayments(order) && (
            <PaymentPanel
              key={`payments-${order.id}`}
              order={order}
              role="producer"
              refresh={refresh}
            />
          )}
          <section className="producer-order-section">
            <h2>La demande</h2>
            <dl className="producer-order-facts">
              <div>
                <dt>Acheteur</dt>
                <dd>Acheteur de démonstration</dd>
              </div>
              <div>
                <dt>Lot concerné</dt>
                <dd>{order.lotId}</dd>
              </div>
              <div>
                <dt>Prix par kg</dt>
                <dd>{money(order.pricePerKg)}</dd>
              </div>
              <div>
                <dt>Montant des produits</dt>
                <dd>{money(order.productsTotalXof)}</dd>
              </div>
            </dl>
            <p className="producer-small-note">
              Hors transport. Les règlements sont suivis séparément.
            </p>
          </section>
          {!hasFulfillment(order) && (
            <section className="producer-order-section">
              <h2>
                {order.mode === "pickup" ? "Retrait chez le producteur" : "Livraison demandée"}
              </h2>
              <p>
                {order.mode === "pickup"
                  ? `${order.product.town}, ${order.product.region}. Le point exact et le créneau restent à convenir.`
                  : order.address}
              </p>
              {order.mode === "delivery_request" && (
                <p>Le tarif et l’organisation du transport restent à confirmer séparément.</p>
              )}
              {order.note && (
                <div className="producer-buyer-note">
                  <span>Précision de l’acheteur</span>
                  <p>{order.note}</p>
                </div>
              )}
            </section>
          )}
          {hasFulfillment(order) && order.note && (
            <section className="producer-order-section">
              <h2>Précision de l’acheteur</h2>
              <p>{order.note}</p>
            </section>
          )}
          <section className="producer-order-section">
            <h2>Réservation du lot</h2>
            <p>
              {order.stockOutAt
                ? `Les ${number(order.quantityKg)} kg ont quitté le stock le ${orderDate(order.stockOutAt)}. Cette quantité n’est plus réservée.`
                : order.status === "cancelled"
                  ? "La quantité de cette commande a été libérée."
                  : `${number(order.quantityKg)} kg restent réservés pour cette commande. Confirmer ou préparer ne réduit pas le stock une deuxième fois.`}
            </p>
            {lot && (
              <dl className="producer-stock-snapshot">
                <div>
                  <dt>Stock physique</dt>
                  <dd>{number(lot.verifiedKg)} kg</dd>
                </div>
                <div>
                  <dt>Total réservé sur le lot</dt>
                  <dd>{number(lot.reservedKg)} kg</dd>
                </div>
              </dl>
            )}
          </section>
          <section className="producer-order-section">
            <h2>Historique du suivi</h2>
            <OrderTimeline order={order} />
          </section>
        </div>
      </div>
    </div>
  );
}
