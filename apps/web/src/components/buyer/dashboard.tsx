"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, ShoppingBasket } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { useOnline } from "@/hooks/use-online";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { ProductVisual } from "@/components/lot-card";
import { OrderStatus, orderDate } from "./order-common";
import { PaymentState } from "@/components/orders/payments-overview";
import { buyerDashboard } from "@/lib/buyer/dashboard";
import { money, number } from "@/lib/utils";

export function BuyerDashboard() {
  const { orders, loaded, error, refresh } = useDemoStock();
  const [filter, setFilter] = useState("active");
  const online = useOnline();
  const data = buyerDashboard(orders);
  const selected =
    filter === "active" ? data.active : filter === "reserved" ? data.reserved : data.own;
  const shown = [...selected]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 5);
  const tasks = [
    { items: data.receipts, label: "Réception à confirmer", plural: "Réceptions à confirmer" },
    { items: data.proposals, label: "Livraison à examiner", plural: "Livraisons à examiner" },
    { items: data.pickups, label: "Retrait à organiser", plural: "Retraits à organiser" },
  ];
  const noTasks =
    tasks.every((task) => task.items.length === 0) && data.paymentsToFollow.length === 0;
  return (
    <div className="page-content buyer-dashboard">
      <header className="dashboard-heading">
        <div>
          <p className="eyebrow">MON ESPACE ACHETEUR</p>
          <h1>Mes achats, en un coup d’œil</h1>
          <p>Commandes, réservations et paiements au même endroit.</p>
        </div>
        <Button asChild variant="accent">
          <Link href="/catalogue">
            <ShoppingBasket size={18} aria-hidden="true" />
            Consulter le marché
          </Link>
        </Button>
      </header>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <>
          {!online && (
            <p className="dashboard-offline" role="status">
              Lecture des données de cet appareil. Reconnectez-vous pour réserver, déclarer un
              versement ou confirmer une réception.
            </p>
          )}
          <dl className="dashboard-sales-metrics buyer-dashboard-metrics">
            <div data-buyer-metric="active">
              <dt>Commandes en cours</dt>
              <dd>
                <strong className="dashboard-metric-value">{data.active.length}</strong>
                <p>Jusqu’à la réception confirmée.</p>
              </dd>
            </div>
            <div data-buyer-metric="reserved">
              <dt>Quantité encore réservée</dt>
              <dd>
                <strong className="dashboard-metric-value">
                  {number(data.reservedKg)} <span>kg</span>
                </strong>
                <p>
                  {data.reserved.length} commande{data.reserved.length > 1 ? "s" : ""}, avant remise
                  ou départ.
                </p>
              </dd>
            </div>
            <div data-buyer-metric="due">
              <dt>Reste à payer connu</dt>
              <dd>
                <strong className="dashboard-metric-value">
                  {money(data.productsDue + data.transportDue)}
                </strong>
                <p>Produits et transport convenu.</p>
              </dd>
            </div>
          </dl>
          <div className="dashboard-columns">
            <section className="dashboard-section" aria-labelledby="buyer-next-title">
              <div className="dashboard-section-heading">
                <h2 id="buyer-next-title">Mes prochaines étapes</h2>
                <Link href="/commandes">
                  Commandes <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className="dashboard-action-list">
                {tasks
                  .filter((task) => task.items.length > 0)
                  .map((task) => (
                    <Link
                      key={task.label}
                      href={
                        task.items.length === 1 ? `/commandes/${task.items[0].id}` : "/commandes"
                      }
                    >
                      <span>{task.items.length === 1 ? task.label : task.plural}</span>
                      <strong>{task.items.length}</strong>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  ))}
                {data.paymentsToFollow.length > 0 && (
                  <Link
                    href={
                      data.paymentsToFollow.length === 1
                        ? `/commandes/${data.paymentsToFollow[0].id}#reglements`
                        : "/commandes/paiements"
                    }
                  >
                    <span>Règlements à suivre</span>
                    <strong>{data.paymentsToFollow.length}</strong>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                )}
                {noTasks && (
                  <p className="buyer-dashboard-empty-note">
                    Aucune action à effectuer pour le moment. Le suivi reste disponible dans vos
                    commandes.
                  </p>
                )}
              </div>
              {data.receipts.length > 0 && (
                <p className="dashboard-note">
                  Confirmez une réception uniquement après avoir reçu la totalité des produits.
                </p>
              )}
            </section>
            <section className="dashboard-section" aria-labelledby="buyer-payments-title">
              <div className="dashboard-section-heading">
                <h2 id="buyer-payments-title">Mes paiements</h2>
                <Link href="/commandes/paiements">
                  Détail <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <dl className="dashboard-balance">
                <div data-buyer-payment="confirmed">
                  <dt>Confirmé en démo</dt>
                  <dd>{money(data.confirmedXof)}</dd>
                </div>
                <div data-buyer-payment="pending">
                  <dt>Déclaré, à vérifier</dt>
                  <dd>{money(data.pendingXof)}</dd>
                </div>
                <div data-buyer-payment="products">
                  <dt>Produits restant à payer</dt>
                  <dd>{money(data.productsDue)}</dd>
                </div>
                <div data-buyer-payment="transport">
                  <dt>Transport restant à payer</dt>
                  <dd>{money(data.transportDue)}</dd>
                </div>
              </dl>
              <p className="dashboard-note">
                Les versements déclarés ne réduisent le solde qu’après confirmation.{" "}
                {data.pendingCount > 0 &&
                  `${data.pendingCount} versement${data.pendingCount > 1 ? "s" : ""} en attente de vérification.`}
              </p>
              {data.unknownTransportCount > 0 && (
                <p className="dashboard-note">
                  Transport à convenir sur {data.unknownTransportCount} commande
                  {data.unknownTransportCount > 1 ? "s" : ""} : ces frais sont exclus du solde
                  connu.
                </p>
              )}
              <Link href="/commandes/paiements" className="buyer-dashboard-payments-link">
                Voir l’historique des paiements <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </section>
          </div>
          <section className="dashboard-section" aria-labelledby="buyer-orders-title">
            <div className="dashboard-section-heading">
              <h2 id="buyer-orders-title">Mes commandes et réservations</h2>
              <Link href="/commandes">
                Tout voir <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="buyer-tabs" aria-label="Afficher les commandes du tableau de bord">
              {[
                ["active", "En cours", data.active.length],
                ["reserved", "Réservations", data.reserved.length],
                ["all", "Toutes", data.own.length],
              ].map(([value, label, count]) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={filter === value}
                  className={filter === value ? "active" : ""}
                  onClick={() => setFilter(String(value))}
                >
                  {label} <span>{count}</span>
                </button>
              ))}
            </div>
            {filter === "reserved" && (
              <p className="dashboard-note">
                Quantités maintenues dans les lots avant remise ou départ :{" "}
                {number(data.reservedKg)} kg, pour {money(data.reservedProductsXof)} de produits.
                Cette valeur ne représente pas un paiement.
              </p>
            )}
            {shown.length ? (
              <div className="buyer-dashboard-orders">
                {shown.map((order) => (
                  <Link
                    className="buyer-dashboard-order"
                    key={order.id}
                    href={`/commandes/${order.id}`}
                  >
                    <div className="buyer-dashboard-order-heading">
                      <strong>{order.reference}</strong>
                      <OrderStatus status={order.status} mode={order.mode} />
                    </div>
                    <div className="buyer-dashboard-order-product">
                      <div className="buyer-product-thumb">
                        <ProductVisual lot={order.product} />
                      </div>
                      <div>
                        <h3>{order.product.product}</h3>
                        <p>
                          {order.product.producer} · {number(order.quantityKg)} kg
                        </p>
                        <span>
                          {order.mode === "pickup" ? "Retrait sur place" : "Livraison demandée"}
                        </span>
                      </div>
                      <strong>{money(order.productsTotalXof)}</strong>
                    </div>
                    <div className="buyer-dashboard-order-foot">
                      <time dateTime={order.createdAt}>{orderDate(order.createdAt)}</time>
                      <PaymentState order={order} />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="buyer-dashboard-empty">
                <h3>
                  {data.own.length === 0
                    ? "Pas encore de commande"
                    : filter === "reserved"
                      ? "Aucune quantité encore réservée"
                      : "Aucune commande en cours"}
                </h3>
                <p>
                  {data.own.length === 0
                    ? "Choisissez un lot sur le marché pour préparer votre première réservation."
                    : "Retrouvez vos commandes reçues ou annulées dans Toutes."}
                </p>
              </div>
            )}
            {selected.length > 5 && (
              <p className="dashboard-note">
                Les 5 commandes les plus récentes de cette sélection sont affichées. Consultez Tout
                voir pour la liste complète.
              </p>
            )}
            {data.receivedCount > 0 && (
              <p className="dashboard-note">
                {data.receivedCount} commande{data.receivedCount > 1 ? "s" : ""} réceptionnée
                {data.receivedCount > 1 ? "s" : ""}. La réception et le règlement restent deux
                suivis distincts.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
