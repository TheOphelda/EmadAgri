"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { useOnline } from "@/hooks/use-online";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { OrderStatus } from "@/components/buyer/order-common";
import { PaymentState } from "@/components/orders/payments-overview";
import { producerDashboard, type DashboardPeriod } from "@/lib/producer/dashboard";
import { availableKg } from "@/lib/demo/lots";
import { money, number } from "@/lib/utils";
import { accountFor } from "@/lib/account/profile";

export function ProducerDashboard() {
  const { lots, orders, accounts, loaded, error, refresh } = useDemoStock();
  const account = accountFor(accounts, "producer");
  const [period, setPeriod] = useState<DashboardPeriod>("all");
  const online = useOnline();
  const data = producerDashboard(lots, orders, period, new Date());
  const actions = [
    { items: data.toConfirm, singular: "Commande à confirmer", plural: "Commandes à confirmer" },
    { items: data.toPrepare, singular: "Commande à préparer", plural: "Commandes à préparer" },
    { items: data.ready, singular: "Commande prête", plural: "Commandes prêtes" },
    { items: data.receiptPending, singular: "Réception attendue", plural: "Réceptions attendues" },
  ];
  return (
    <div className="page-content producer-dashboard">
      <header className="dashboard-heading">
        <div>
          <p className="eyebrow">TABLEAU DE BORD PRODUCTEUR</p>
          <h1>
            {loaded && !error
              ? `Bonjour, ${account.displayName.split(/\s+/)[0]}`
              : "Mon espace producteur"}
          </h1>
          <p>
            Vos ventes, stocks et règlements
            {loaded && !error && [account.town, account.region].filter(Boolean).length > 0
              ? ` · ${[account.town, account.region].filter(Boolean).join(", ")}`
              : ""}
            .
          </p>
        </div>
        <Button asChild variant="accent">
          <Link href="/lots/nouveau">
            <Plus size={18} aria-hidden="true" />
            Déclarer un lot
          </Link>
        </Button>
      </header>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <>
          {!online && (
            <p className="dashboard-offline" role="status">
              Lecture des données enregistrées sur cet appareil. Les disponibilités réelles restent
              à confirmer après reconnexion.
            </p>
          )}
          <section aria-labelledby="dashboard-sales-title" className="dashboard-sales">
            <div className="dashboard-section-heading">
              <h2 id="dashboard-sales-title">Mon activité</h2>
              <div className="dashboard-period" aria-label="Période des ventes et encaissements">
                {[
                  ["all", "Toute l’activité"],
                  ["7", "7 jours"],
                  ["30", "30 jours"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={period === value}
                    onClick={() => setPeriod(value as DashboardPeriod)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <p className="dashboard-period-hint">
              {period === "all"
                ? "Depuis le début de la démonstration."
                : `${period} jours calendaires, aujourd’hui inclus, à l’heure du Sénégal.`}
            </p>
            <dl className="dashboard-sales-metrics">
              <div data-metric="sales">
                <dt>Ventes réceptionnées</dt>
                <dd>
                  <strong className="dashboard-metric-value">{money(data.salesGross)}</strong>
                  <p>Produits uniquement, hors transport.</p>
                </dd>
              </div>
              <div data-metric="volume">
                <dt>Volume réceptionné</dt>
                <dd>
                  <strong className="dashboard-metric-value">
                    {number(data.soldKg)} <span>kg</span>
                  </strong>
                  <p>
                    {data.completed.length} commande{data.completed.length > 1 ? "s" : ""}{" "}
                    réceptionnée{data.completed.length > 1 ? "s" : ""}.
                  </p>
                </dd>
              </div>
              <div data-metric="cash">
                <dt>Encaissements produits</dt>
                <dd>
                  <strong className="dashboard-metric-value">{money(data.productsCash)}</strong>
                  <p>Acomptes inclus.</p>
                </dd>
              </div>
            </dl>
            {data.undatedRecords > 0 && (
              <p className="dashboard-note">
                {data.undatedRecords} événement{data.undatedRecords > 1 ? "s" : ""} sans date de
                réception ou de constat : inclus dans Toute l’activité, exclu des périodes de 7 et
                30 jours.
              </p>
            )}
            {data.salesByProduct.length ? (
              <div className="dashboard-product-sales">
                <table>
                  <caption>Ventes réceptionnées par produit</caption>
                  <thead>
                    <tr>
                      <th scope="col">Produit</th>
                      <th scope="col">Volume</th>
                      <th scope="col">Montant brut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.salesByProduct.map((item) => (
                      <tr key={item.product}>
                        <th scope="row">{item.product}</th>
                        <td>{number(item.quantityKg)} kg</td>
                        <td>{money(item.amountXof)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="dashboard-empty-sales">
                Aucune réception confirmée sur cette période. Les commandes en préparation ne sont
                pas comptées comme des ventes réceptionnées.
              </p>
            )}
            <details className="dashboard-explanation">
              <summary>Comprendre les montants</summary>
              <p>
                Les ventes sont comptées à la réception ; les encaissements à leur constat. Ces
                montants peuvent différer.
              </p>
              <p>
                La commission reste à définir. Le revenu net producteur n’est pas encore calculé.
              </p>
            </details>
          </section>
          <div className="dashboard-columns">
            <section aria-labelledby="dashboard-actions-title" className="dashboard-section">
              <div className="dashboard-section-heading">
                <h2 id="dashboard-actions-title">À suivre maintenant</h2>
                <Link href="/producteur/commandes">
                  Commandes <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className="dashboard-action-list">
                {actions
                  .filter(({ items }) => items.length > 0)
                  .map(({ items, singular, plural }) => (
                    <Link
                      key={singular}
                      href={
                        items.length === 1
                          ? `/producteur/commandes/${items[0].id}`
                          : "/producteur/commandes"
                      }
                    >
                      <span>{items.length === 1 ? singular : plural}</span>
                      <strong>{items.length}</strong>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  ))}
                {data.pendingPaymentCount > 0 && (
                  <Link href="/producteur/commandes/paiements">
                    <span>Versements à vérifier</span>
                    <strong>{data.pendingPaymentCount}</strong>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                )}
                {actions.every(({ items }) => items.length === 0) &&
                  data.pendingPaymentCount === 0 && (
                    <p className="dashboard-empty-sales">
                      Pas de commande ou de versement à traiter pour le moment.
                    </p>
                  )}
              </div>
            </section>
            <section aria-labelledby="dashboard-settlements-title" className="dashboard-section">
              <div className="dashboard-section-heading">
                <div>
                  <h2 id="dashboard-settlements-title">Règlements</h2>
                  <p className="dashboard-current">Situation actuelle · toutes périodes</p>
                </div>
                <Link href="/producteur/commandes/paiements">
                  Détail <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <dl className="dashboard-balance">
                <div data-balance="products">
                  <dt>Produits restant à régler</dt>
                  <dd>{money(data.productsDue)}</dd>
                </div>
                <div data-balance="transport">
                  <dt>Transport restant à régler</dt>
                  <dd>{money(data.transportDue)}</dd>
                </div>
                <div data-balance="pending">
                  <dt>Versements à vérifier</dt>
                  <dd>{money(data.paymentsPending)}</dd>
                </div>
              </dl>
              <p className="dashboard-note">
                Les versements à vérifier ne réduisent pas encore le solde.
              </p>
              {data.unknownTransport > 0 && (
                <p className="dashboard-note">
                  {data.unknownTransport} commande{data.unknownTransport > 1 ? "s" : ""} avec
                  transport à convenir : ces frais sont exclus du solde.
                </p>
              )}
              <p className="dashboard-transport-cash">
                Transport constaté sur la période : <strong>{money(data.transportCash)}</strong>.
                Suivi séparé des encaissements produits.
              </p>
            </section>
          </div>
          <section aria-labelledby="dashboard-stocks-title" className="dashboard-section">
            <div className="dashboard-section-heading">
              <div>
                <h2 id="dashboard-stocks-title">Mes stocks</h2>
                <p className="dashboard-current">Situation actuelle · toutes périodes</p>
              </div>
              <Link href="/mes-lots">
                Mes lots <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <dl className="stats-grid dashboard-stock-metrics">
              <div data-stock="available">
                <dt>Disponible vérifié</dt>
                <dd>
                  {number(data.availableKg)} <span>kg</span>
                </dd>
              </div>
              <div data-stock="reserved">
                <dt>Réservé</dt>
                <dd>
                  {number(data.reservedKg)} <span>kg</span>
                </dd>
              </div>
              <div data-stock="physical">
                <dt>Stock physique vérifié</dt>
                <dd>
                  {number(data.physicalKg)} <span>kg</span>
                </dd>
              </div>
            </dl>
            <div className="dashboard-stock-list">
              {data.ownLots.map((lot) => (
                <article key={lot.id} className="dashboard-stock-row">
                  <div className="dashboard-stock-label">
                    <h3>{lot.product}</h3>
                    <span>
                      {lot.id} · {lot.town}
                    </span>
                  </div>
                  {lot.status === "declared" ? (
                    <div className="dashboard-stock-unverified">
                      <strong>{number(lot.declaredKg)} kg déclarés</strong>
                      <span>À vérifier · exclus du disponible</span>
                    </div>
                  ) : (
                    <div className="dashboard-stock-detail">
                      <div className="dashboard-stock-amounts">
                        <strong>{number(availableKg(lot))} kg disponibles</strong>
                        <span>{number(lot.reservedKg)} kg réservés</span>
                      </div>
                      <div className="dashboard-stock-bar" aria-hidden="true">
                        <span
                          style={{
                            width: `${lot.verifiedKg > 0 ? (availableKg(lot) / lot.verifiedKg) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <p>
                        {number(lot.verifiedKg)} kg physiques
                        {lot.verifiedKg === 0
                          ? " · Stock épuisé"
                          : availableKg(lot) === 0
                            ? " · Tout le stock est réservé"
                            : availableKg(lot) < lot.minimumKg
                              ? " · Disponible inférieur au minimum de commande"
                              : ""}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
            {data.ownLots.length === 0 && (
              <p className="dashboard-empty-sales">Aucun lot enregistré pour ce producteur.</p>
            )}
            {data.declaredLots.length > 0 && (
              <p className="dashboard-note">
                {data.declaredLots.length} lot{data.declaredLots.length > 1 ? "s" : ""} en attente
                de contrôle. Seules les quantités vérifiées sont disponibles à la vente.
              </p>
            )}
            <details className="dashboard-explanation">
              <summary>Comment est calculé le disponible ?</summary>
              <p>
                Disponible = stock physique vérifié − réservations. Les quantités remises ou
                expédiées ne sont déduites qu’une seule fois.
              </p>
            </details>
          </section>
          <section aria-labelledby="dashboard-orders-title" className="dashboard-section">
            <div className="dashboard-section-heading">
              <h2 id="dashboard-orders-title">Dernières commandes</h2>
              <Link href="/producteur/commandes">
                Tout voir <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
            {data.recentOrders.length ? (
              <div className="dashboard-recent-orders">
                {data.recentOrders.map((order) => (
                  <Link key={order.id} href={`/producteur/commandes/${order.id}`}>
                    <div>
                      <strong>{order.reference}</strong>
                      <OrderStatus status={order.status} mode={order.mode} producer />
                    </div>
                    <p>
                      {order.product.product} · {number(order.quantityKg)} kg ·{" "}
                      {money(order.productsTotalXof)}
                    </p>
                    <PaymentState order={order} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="dashboard-empty-orders">
                <h3>Aucune commande reçue</h3>
                <p>Les nouvelles réservations de vos lots apparaîtront ici.</p>
              </div>
            )}
          </section>
        </>
      )}
      <Link className="dashboard-market-link" href="/catalogue">
        Explorer le marché <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
