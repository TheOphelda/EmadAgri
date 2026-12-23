"use client";
import Link from "next/link";
import { useState } from "react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { ProductVisual } from "@/components/lot-card";
import { demoBuyerId } from "@/lib/buyer/types";
import { money, number } from "@/lib/utils";
import { orderDate, OrderStatus } from "./order-common";
import { PaymentState } from "@/components/orders/payments-overview";

export function OrdersList() {
  const { orders, loaded, error, refresh } = useDemoStock();
  const [filter, setFilter] = useState("all");
  const ownOrders = orders.filter((order) => order.buyerId === demoBuyerId);
  const filtered = ownOrders.filter(
    (order) =>
      filter === "all" ||
      (filter === "reserved"
        ? !["cancelled", "delivered"].includes(order.status)
        : order.status === filter),
  );
  return (
    <div className="page-content buyer-page">
      <div className="buyer-heading">
        <h1>Mes commandes</h1>
        <p>Retrouvez vos réservations et leurs détails.</p>
        <Link className="payments-access-link" href="/commandes/paiements">
          Voir les paiements
        </Link>
      </div>
      <div className="buyer-tabs" aria-label="Filtrer les commandes">
        {[
          ["all", "Toutes"],
          ["reserved", "En cours"],
          ["delivered", "Reçues"],
          ["cancelled", "Annulées"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            className={filter === value ? "active" : ""}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : !filtered.length ? (
        <div className="buyer-empty">
          <h2>
            {ownOrders.length ? "Aucune commande dans cette catégorie" : "Pas encore de commande"}
          </h2>
          <p>
            {ownOrders.length
              ? "Vous pouvez retrouver les autres commandes dans l’onglet Toutes."
              : "Choisissez un produit sur le marché pour préparer votre première réservation."}
          </p>
          <Button asChild variant="outline">
            <Link href="/catalogue">Consulter le marché</Link>
          </Button>
        </div>
      ) : (
        <div className="buyer-orders-list">
          {filtered.map((order) => (
            <Link key={order.id} href={`/commandes/${order.id}`} className="buyer-order-row">
              <div className="buyer-order-top">
                <span>{order.reference}</span>
                <OrderStatus status={order.status} mode={order.mode} />
              </div>
              <PaymentState order={order} />
              <div className="buyer-order-content">
                <div className="buyer-product-thumb">
                  <ProductVisual lot={order.product} />
                </div>
                <div>
                  <h2>{order.product.product}</h2>
                  <p>
                    {number(order.quantityKg)} kg · {order.product.producer}
                  </p>
                  <span>{orderDate(order.createdAt)}</span>
                </div>
                <strong>{money(order.productsTotalXof)}</strong>
              </div>
            </Link>
          ))}
        </div>
      )}
      <p className="buyer-local-note">
        Les commandes de cette démonstration restent sur cet appareil. Aucun producteur n’est
        contacté.
      </p>
    </div>
  );
}
