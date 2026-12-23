"use client";
import Link from "next/link";
import { useState } from "react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "@/components/stock-state";
import { demoBuyerId, type DemoOrder } from "@/lib/buyer/types";
import { isProducerOrder } from "@/lib/producer/orders";
import { canTrackPayments, paymentSummary } from "@/lib/orders/payments";
import { money } from "@/lib/utils";

export function PaymentState({ order }: { order: DemoOrder }) {
  if (!canTrackPayments(order)) return null;
  const summary = paymentSummary(order);
  return (
    <span className={`payment-list-state ${summary.complete ? "settled" : ""}`}>
      {summary.label}
    </span>
  );
}
export function PaymentsOverview({ role }: { role: "buyer" | "producer" }) {
  const { orders, loaded, error, refresh } = useDemoStock();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const base = role === "buyer" ? "/commandes" : "/producteur/commandes";
  const own = orders.filter(
    (order) =>
      canTrackPayments(order) &&
      (role === "buyer" ? order.buyerId === demoBuyerId : isProducerOrder(order)),
  );
  const summaries = own.map((order) => ({ order, ...paymentSummary(order) }));
  const shown = summaries.filter(
    (item) =>
      (filter === "all" ||
        (filter === "pending"
          ? item.pending > 0
          : filter === "settled"
            ? item.complete
            : !item.complete)) &&
      `${item.order.reference} ${item.order.product.product}`
        .toLocaleLowerCase("fr")
        .includes(query.trim().toLocaleLowerCase("fr")),
  );
  return (
    <div className="page-content buyer-page payments-page">
      <Link href={base} className="back-link">
        {role === "buyer" ? "Retour à mes commandes" : "Retour aux commandes reçues"}
      </Link>
      <div className="buyer-heading">
        <h1>Paiements et règlements</h1>
        <p>
          {role === "buyer"
            ? "Suivez vos versements et les montants restant à régler."
            : "Retrouvez les encaissements et les versements à vérifier."}
        </p>
      </div>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <>
          <div className="payments-overview-totals">
            <div>
              <span>Confirmé en démo</span>
              <strong>{money(summaries.reduce((sum, item) => sum + item.confirmed, 0))}</strong>
            </div>
            <div>
              <span>Reste à régler</span>
              <strong>{money(summaries.reduce((sum, item) => sum + item.remaining, 0))}</strong>
            </div>
            <div>
              <span>À vérifier</span>
              <strong>{money(summaries.reduce((sum, item) => sum + item.pending, 0))}</strong>
            </div>
          </div>
          <p className="buyer-field-hint">
            Commandes acceptées uniquement. Les frais de transport non convenus sont exclus du
            solde. Les versements à vérifier ne réduisent pas le reste à régler.
          </p>
          <div className="buyer-tabs" aria-label="Filtrer les règlements">
            {[
              ["all", "Toutes"],
              ["due", "À régler"],
              ["pending", "À vérifier"],
              ["settled", "Réglées"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={filter === value}
                className={filter === value ? "active" : ""}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="payments-search">
            Rechercher une commande
            <input
              type="search"
              placeholder="Référence ou produit"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {shown.length ? (
            <div className="payments-overview-list">
              {shown.map((item) => (
                <Link
                  key={item.order.id}
                  href={`${base}/${item.order.id}#reglements`}
                  className="payments-overview-row"
                >
                  <div>
                    <strong>{item.order.reference}</strong>
                    <PaymentState order={item.order} />
                  </div>
                  <p>
                    {item.order.product.product} · {item.order.product.producer}
                  </p>
                  <dl>
                    <div>
                      <dt>Confirmé</dt>
                      <dd>{money(item.confirmed)}</dd>
                    </div>
                    <div>
                      <dt>Reste à régler</dt>
                      <dd>{money(item.remaining)}</dd>
                    </div>
                  </dl>
                  {item.pending > 0 && (
                    <p className="payment-pending">{money(item.pending)} à vérifier</p>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div className="buyer-empty">
              <h2>
                {own.length ? "Aucun règlement dans cette sélection" : "Aucun règlement à suivre"}
              </h2>
              <p>
                {own.length
                  ? "Modifiez les filtres ou votre recherche."
                  : "Le suivi apparaît après acceptation d’une commande par le producteur."}
              </p>
            </div>
          )}
        </>
      )}
      <p className="buyer-local-note">
        Démonstration locale. Les montants confirmés ne constituent pas un rapprochement bancaire ou
        une clôture comptable.
      </p>
    </div>
  );
}
