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
                <dd>{money(data.salesGross)}</dd>
                <p>Montant brut des produits, hors transport.</p>
              </div>
              <div data-metric="volume">
                <dt>Volume réceptionné</dt>
                <dd>
                  {number(data.soldKg)} <span>kg</span>
                </dd>
                <p>
                  {data.completed.length} commande{data.completed.length > 1 ? "s" : ""}{" "}
                  réceptionnée{data.completed.length > 1 ? "s" : ""}.
                </p>
              </div>
              <div data-metric="cash">
                <dt>Encaissements produits</dt>
                <dd>{money(data.productsCash)}</dd>
                <p>Constatés en démo sur la période, acomptes inclus.</p>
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
            <p className="dashboard-note">
              Les ventes sont datées à la réception ; les encaissements à leur constat. Ces deux
              montants peuvent donc différer.
            </p>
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
              <p className="dashboard-note">
                Commission à paramétrer. Le montant net producteur n’est pas encore calculé.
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
            <p className="dashboard-note">
              Disponible = stock physique vérifié − réservations. Une sortie de commande n’est
              déduite qu’une seule fois.
            </p>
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
                <p>
                  Les réservations de vos lots apparaîtront ici. Les réservations seules ne comptent
                  pas comme des ventes.
                </p>
              </div>
            )}
          </section>
        </>
      )}
      <Link className="dashboard-market-link" href="/catalogue">
        Explorer le marché <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
      <p className="dashboard-demo-note">
        Données de démonstration sur cet appareil. Aucun montant ne constitue un relevé bancaire ou
        un revenu net réel.
      </p>
    </div>
  );
}
