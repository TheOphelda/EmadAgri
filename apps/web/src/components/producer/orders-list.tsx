"use client";
import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { ProductVisual } from "@/components/lot-card";
import { OrderStatus, orderDate } from "@/components/buyer/order-common";
import { PaymentState } from "@/components/orders/payments-overview";
import { isProducerOrder } from "@/lib/producer/orders";
import { money, number } from "@/lib/utils";

export function ProducerOrdersList() {
  const { orders, loaded, error, refresh } = useDemoStock();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const own = orders.filter(isProducerOrder);
  const search = query
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
  const filtered = own.filter(
    (order) =>
      (filter === "all" ||
        (filter === "receipt_pending"
          ? ["awaiting_receipt", "in_delivery"].includes(order.status)
          : order.status === filter)) &&
      `${order.reference} ${order.product.product} ${order.lotId}`
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .includes(search),
  );
  return (
    <div className="page-content producer-orders-page">
      <div className="producer-orders-heading">
        <h1>Commandes reçues</h1>
        <p>Confirmez vos commandes et suivez leur préparation.</p>
        <Link className="payments-access-link" href="/producteur/commandes/paiements">
          Voir les règlements
        </Link>
      </div>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : !own.length ? (
        <div className="producer-empty-orders">
          <h2>Aucune commande reçue</h2>
          <p>Les réservations de vos lots créées dans le parcours acheteur apparaîtront ici.</p>
          <Button asChild variant="outline">
            <Link href="/catalogue/LOT-001">Tester le parcours acheteur</Link>
          </Button>
          <p className="producer-demo-caption">
            Espace de démonstration de Moussa Ndiaye. Aucune commande réelle.
          </p>
        </div>
      ) : (
        <>
          <div className="search-field producer-order-search">
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              aria-label="Rechercher une commande reçue"
              placeholder="Référence, produit ou lot"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="producer-order-filters" aria-label="État des commandes reçues">
            {[
              ["all", "Toutes"],
              ["reserved", "À confirmer"],
              ["confirmed", "À préparer"],
              ["preparing", "En préparation"],
              ["ready", "Prêtes"],
              ["receipt_pending", "Réception attendue"],
              ["delivered", "Réceptionnées"],
              ["cancelled", "Annulées"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={filter === value}
                className={filter === value ? "active" : ""}
                onClick={() => setFilter(value)}
              >
                {label}
                <span>
                  {value === "all"
                    ? own.length
                    : own.filter((order) =>
                        value === "receipt_pending"
                          ? ["awaiting_receipt", "in_delivery"].includes(order.status)
                          : order.status === value,
                      ).length}
                </span>
              </button>
            ))}
          </div>
          <p className="producer-order-results" role="status">
            {filtered.length} commande{filtered.length > 1 ? "s" : ""}
          </p>
          <div className="producer-orders-list">
            {filtered.map((order) => (
              <Link
                className="producer-order-row"
                href={`/producteur/commandes/${order.id}`}
                key={order.id}
              >
                <div className="producer-order-row-top">
                  <span>{order.reference}</span>
                  <OrderStatus status={order.status} producer mode={order.mode} />
                </div>
                <PaymentState order={order} />
                <div className="producer-order-row-main">
                  <div className="buyer-product-thumb">
                    <ProductVisual lot={order.product} />
                  </div>
                  <div>
                    <h2>{order.product.product}</h2>
                    <p>
                      {number(order.quantityKg)} kg · {order.lotId}
                    </p>
                    <span>Acheteur de démonstration</span>
                  </div>
                  <strong>{money(order.productsTotalXof)}</strong>
                </div>
                <div className="producer-order-row-bottom">
                  <span>
                    {order.mode === "pickup" ? "Retrait chez le producteur" : "Livraison demandée"}
                  </span>
                  <time dateTime={order.createdAt}>{orderDate(order.createdAt)}</time>
                </div>
              </Link>
            ))}
          </div>
          {!filtered.length && (
            <div className="producer-empty-orders">
              <h2>Aucune commande dans cette sélection</h2>
              <p>Modifiez le filtre ou la recherche pour retrouver vos commandes.</p>
            </div>
          )}
        </>
      )}
      <p className="producer-demo-caption">
        Suivi local de démonstration. Aucun client n’est contacté.
      </p>
    </div>
  );
}
