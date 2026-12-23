"use client";
import { useRef, useState } from "react";
import type { DemoOrder, OrderPayment, PaymentAllocation, PaymentMethod } from "@/lib/buyer/types";
import {
  paymentAllocations,
  paymentBalance,
  paymentMethods,
  paymentSummary,
  PaymentError,
  todayInDakar,
  updatePayment,
  type PaymentCommand,
} from "@/lib/orders/payments";
import { orderVersion } from "@/lib/orders/workflow";
import { useOnline } from "@/hooks/use-online";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/utils";
import { orderDate } from "@/components/buyer/order-common";

type FormAction = {
  id: string;
  name: PaymentCommand["action"];
  version: number;
  payment?: OrderPayment;
};
const titles = {
  declare: "Déclarer un versement",
  record: "Enregistrer un encaissement",
  confirm: "Confirmer l’encaissement",
  reject: "Refuser cette déclaration",
};
export function PaymentPanel({
  order,
  role,
  refresh,
}: {
  order: DemoOrder;
  role: "buyer" | "producer";
  refresh: () => Promise<void>;
}) {
  const online = useOnline();
  const [action, setAction] = useState<FormAction>();
  const [allocation, setAllocation] = useState<PaymentAllocation>("products");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(todayInDakar);
  const [note, setNote] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ version: number; text: string }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const products = paymentBalance(order, "products"),
    transport = paymentBalance(order, "transport");
  const summary = paymentSummary(order);
  const transportKnown =
    order.mode === "delivery_request" && order.deliveryPlan?.status === "accepted";
  const available = products.declarable + transport.declarable;
  const prefix = `payment-${role}`;
  function prepare(name: FormAction["name"], payment?: OrderPayment) {
    setAction({ id: crypto.randomUUID(), name, version: orderVersion(order), payment });
    setAllocation(products.declarable > 0 ? "products" : "transport");
    setAmount("");
    setMethod("cash");
    setReference("");
    setNote("");
    setAck(false);
    setPaidOn(todayInDakar());
    setError("");
    setResult(undefined);
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "start" });
    });
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!action || busy) return;
    setBusy(true);
    setError("");
    try {
      await updatePayment({
        id: action.id,
        action: action.name,
        role,
        orderId: order.id,
        expectedVersion: action.version,
        paymentId: action.payment?.id,
        amount,
        allocation,
        method,
        reference,
        paidOn,
        note,
        acknowledged: ack,
      });
      await refresh();
      setAction(undefined);
      setResult({
        version: action.version + 1,
        text: {
          declare: "Versement déclaré. Le solde confirmé reste inchangé jusqu’à vérification.",
          record: "Encaissement enregistré dans la démonstration.",
          confirm: "Encaissement confirmé dans la démonstration.",
          reject: "Déclaration refusée. Le motif est visible dans les deux espaces.",
        }[action.name],
      });
    } catch (err) {
      setError(
        err instanceof PaymentError
          ? err.message
          : "Le règlement n’a pas été enregistré. Réessayez.",
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="payment-panel" id="reglements" aria-label="Paiements et règlements">
      {result && result.version === orderVersion(order) && (
        <p className="payment-result" role="status">
          {result.text}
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
            {titles[action.name]}
          </h2>
          <p className="payment-intro">{order.reference} · démonstration locale</p>
          {action.payment ? (
            <div className="payment-review">
              <strong>{money(action.payment.amountXof)}</strong>
              <p>
                {paymentAllocations[action.payment.allocation]} ·{" "}
                {paymentMethods[action.payment.method]}
              </p>
              <p>Versement du {action.payment.paidOn.split("-").reverse().join("/")}</p>
              <p>Bénéficiaire déclaré : {action.payment.recipientName}</p>
              {action.payment.reference && <p>Référence : {action.payment.reference}</p>}
              {action.payment.note && <p>{action.payment.note}</p>}
            </div>
          ) : (
            <>
              <div className="buyer-field">
                <label htmlFor={`${prefix}-allocation`}>Affectation du versement</label>
                <select
                  id={`${prefix}-allocation`}
                  value={allocation}
                  onChange={(event) => setAllocation(event.target.value as PaymentAllocation)}
                >
                  <option value="products">Produits</option>
                  {transportKnown && <option value="transport">Transport</option>}
                </select>
                <p className="buyer-field-hint">
                  Montant disponible à déclarer :{" "}
                  {money(paymentBalance(order, allocation).declarable)}. Les déclarations en attente
                  sont déjà prises en compte.
                </p>
              </div>
              <div className="buyer-field">
                <label htmlFor={`${prefix}-amount`}>Montant du versement (FCFA)</label>
                <p className="buyer-field-hint">
                  Bénéficiaire déclaré :{" "}
                  {allocation === "products"
                    ? order.product.producer
                    : order.deliveryPlan?.carrierName}
                  .
                </p>
                <input
                  id={`${prefix}-amount`}
                  inputMode="numeric"
                  maxLength={12}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Ex. 25000"
                />
              </div>
              <div className="buyer-field">
                <label htmlFor={`${prefix}-method`}>Mode de paiement</label>
                <select
                  id={`${prefix}-method`}
                  value={method}
                  onChange={(event) => setMethod(event.target.value as PaymentMethod)}
                >
                  {Object.entries(paymentMethods).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="buyer-field">
                <label htmlFor={`${prefix}-date`}>Date du versement</label>
                <input
                  id={`${prefix}-date`}
                  type="date"
                  max={todayInDakar()}
                  value={paidOn}
                  onChange={(event) => setPaidOn(event.target.value)}
                />
              </div>
              <div className="buyer-field">
                <label htmlFor={`${prefix}-reference`}>
                  Référence du versement {method === "cash" && <span>(facultatif)</span>}
                </label>
                <input
                  id={`${prefix}-reference`}
                  value={reference}
                  maxLength={120}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder={
                    method === "cash"
                      ? "Référence du reçu, si disponible"
                      : "Référence de transaction de démonstration"
                  }
                />
                <p className="buyer-field-hint">
                  Aucun code secret, code de validation ou numéro de carte n’est demandé.
                </p>
              </div>
            </>
          )}
          <div className="buyer-field">
            <label htmlFor={`${prefix}-note`}>
              {action.name === "reject" ? "Motif du refus" : "Précision pour le suivi (facultatif)"}
            </label>
            <textarea
              id={`${prefix}-note`}
              value={note}
              maxLength={500}
              rows={3}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          {action.name !== "reject" && (
            <label className="payment-check">
              <input
                type="checkbox"
                checked={ack}
                onChange={(event) => setAck(event.target.checked)}
              />
              <span>
                {action.name === "declare"
                  ? "Je déclare avoir effectué ce versement. Il reste à vérifier."
                  : "J’ai vérifié ce règlement et son montant auprès du bénéficiaire indiqué."}
              </span>
            </label>
          )}
          <Button
            variant="accent"
            type="submit"
            className="payment-primary"
            disabled={busy || !online}
            aria-busy={busy}
          >
            {busy
              ? "Enregistrement…"
              : action.name === "declare"
                ? "Enregistrer ma déclaration"
                : action.name === "record"
                  ? "Confirmer la saisie"
                  : action.name === "confirm"
                    ? "Confirmer l’encaissement"
                    : "Confirmer le refus"}
          </Button>
          <button
            type="button"
            className="payment-secondary"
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
          <div className="payment-heading">
            <h2>Paiements et règlements</h2>
            <span className={`payment-state ${summary.complete ? "settled" : ""}`}>
              {summary.label}
            </span>
          </div>
          <dl className="payment-breakdown">
            <div>
              <dt>Produits</dt>
              <dd>{money(products.due)}</dd>
            </div>
            <div>
              <dt>Transport</dt>
              <dd>
                {order.mode === "pickup"
                  ? "Retrait sur place"
                  : transportKnown
                    ? money(transport.due)
                    : "À convenir"}
              </dd>
            </div>
          </dl>
          <div className="payment-totals">
            <div>
              <span>Confirmé en démo</span>
              <strong>{money(summary.confirmed)}</strong>
            </div>
            <div>
              <span>Reste à régler</span>
              <strong>{money(summary.remaining)}</strong>
            </div>
          </div>
          {order.mode === "delivery_request" && !transportKnown && (
            <p className="buyer-field-hint">
              Le solde porte sur les produits. Le transport sera ajouté après accord sur ses frais.
            </p>
          )}
          {summary.pending > 0 && (
            <p className="payment-pending">
              {money(summary.pending)} déclarés, en attente de vérification. Cette somme n’est pas
              encore déduite du solde.
            </p>
          )}
          {available > 0 && (
            <Button
              variant="accent"
              className="payment-primary"
              disabled={!online}
              onClick={() => prepare(role === "buyer" ? "declare" : "record")}
            >
              {role === "buyer" ? "Déclarer un versement" : "Enregistrer un encaissement"}
            </Button>
          )}
          {summary.complete && (
            <p className="payment-complete">
              Le montant convenu est réglé dans la démo. La réception et la clôture comptable
              restent distinctes.
            </p>
          )}
          {(order.payments ?? []).length > 0 ? (
            <ol className="payment-history" aria-label="Historique des règlements">
              {[...(order.payments ?? [])].reverse().map((payment) => (
                <li key={payment.id}>
                  <div className="payment-entry-heading">
                    <strong>{money(payment.amountXof)}</strong>
                    <span className={`payment-entry-status ${payment.status}`}>
                      {payment.status === "pending"
                        ? "À vérifier"
                        : payment.status === "confirmed"
                          ? "Confirmé en démo"
                          : "Refusé"}
                    </span>
                  </div>
                  <p>
                    {paymentAllocations[payment.allocation]} · {paymentMethods[payment.method]} ·{" "}
                    {payment.paidOn.split("-").reverse().join("/")}
                  </p>
                  {payment.reference && <p>Référence : {payment.reference}</p>}
                  <p>Bénéficiaire déclaré : {payment.recipientName}</p>
                  {payment.note && <p>{payment.note}</p>}
                  <p className="payment-entry-meta">
                    {payment.declaredBy === "buyer"
                      ? "Déclaré par l’acheteur"
                      : "Saisi par le producteur"}{" "}
                    le {orderDate(payment.createdAt)}.
                  </p>
                  {payment.decidedAt && (
                    <p className="payment-entry-meta">
                      {payment.status === "confirmed" ? "Constaté" : "Refusé"} par le producteur le{" "}
                      {orderDate(payment.decidedAt)}.
                    </p>
                  )}
                  {payment.decisionNote && (
                    <p className="payment-decision">
                      {payment.status === "rejected" ? "Motif" : "Précision"} :{" "}
                      {payment.decisionNote}
                    </p>
                  )}
                  {role === "producer" && payment.status === "pending" && (
                    <div className="payment-entry-actions">
                      <button
                        type="button"
                        disabled={!online}
                        onClick={() => prepare("confirm", payment)}
                      >
                        Vérifier ce versement
                      </button>
                      <button
                        type="button"
                        disabled={!online}
                        onClick={() => prepare("reject", payment)}
                      >
                        Refuser
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="payment-empty">Aucun versement enregistré sur cette commande.</p>
          )}
          {role === "producer" && (
            <details className="payment-commercial">
              <summary>Commission et montant net</summary>
              <dl className="payment-breakdown">
                <div>
                  <dt>Montant brut des produits</dt>
                  <dd>{money(products.due)}</dd>
                </div>
                <div>
                  <dt>Commission EMAD AGRI</dt>
                  <dd>À paramétrer</dd>
                </div>
                <div>
                  <dt>Net producteur attendu</dt>
                  <dd>Non calculé</dd>
                </div>
              </dl>
              <p>
                Le net sera fourni après validation des commissions et frais applicables. Le
                transport est suivi séparément.
              </p>
            </details>
          )}
        </>
      )}
      {!online && (
        <p className="buyer-field-error">Reconnectez-vous pour enregistrer un règlement.</p>
      )}
      <p className="payment-demo-note">
        Suivi manuel de démonstration. Aucun débit, transfert ou rapprochement bancaire réel.
      </p>
    </section>
  );
}
