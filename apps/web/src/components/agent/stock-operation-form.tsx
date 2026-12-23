"use client";
import { useRef, useState } from "react";
import { CheckCircle2, ClipboardCheck, Save, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  commitDemoStock,
  demoAgent,
  methods,
  operationNames,
  previewStockOperation,
  type AgentLot,
  type OperationKind,
  type StockCommand,
} from "@/lib/agent/stock";
import { number } from "@/lib/utils";

export function StockOperationForm({
  lot,
  refresh,
}: {
  lot: AgentLot;
  refresh: () => Promise<void>;
}) {
  const [kind, setKind] = useState<OperationKind>("correction");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState("");
  const [proof, setProof] = useState("");
  const [prepared, setPrepared] = useState<{
    command: StockCommand;
    beforeKg: number;
    afterKg: number;
    availableKg: number;
    deltaKg: number;
  }>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  function prepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    try {
      const command: StockCommand = {
        id: crypto.randomUUID(),
        lotId: lot.id,
        expectedVersion: lot.version,
        kind: lot.status === "declared" ? "verification" : kind,
        quantity,
        reason,
        method,
        proof,
      };
      const result = previewStockOperation(lot, command);
      setPrepared({ command, beforeKg: lot.verifiedKg, ...result });
      requestAnimationFrame(() => {
        reviewHeading.current?.focus();
        reviewHeading.current?.scrollIntoView({ block: "center" });
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Vérifiez les informations saisies.");
    }
  }
  async function confirm() {
    if (!prepared || saving) return;
    setSaving(true);
    setError("");
    try {
      await commitDemoStock(prepared.command);
      await refresh();
      setPrepared(undefined);
      setQuantity("");
      setReason("");
      setProof("");
      setSaved(true);
    } catch (error) {
      setError(
        error instanceof Error && error.name === "Error"
          ? error.message
          : "L’opération n’a pas été enregistrée sur cet appareil. Vérifiez le stockage puis réessayez.",
      );
      await refresh();
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="agent-operation" aria-labelledby="stock-operation-title">
      <div className="form-section-title">
        <span>
          <ClipboardCheck size={22} />
        </span>
        <h2 id="stock-operation-title">
          {lot.status === "declared" ? "Vérifier ce lot" : "Mettre à jour le stock"}
        </h2>
      </div>
      {saved && (
        <div className="success-message" role="status">
          <CheckCircle2 size={24} />
          <div>
            <strong>Simulation enregistrée sur cet appareil</strong>
            <p>
              Le catalogue de démonstration et l’historique ont été actualisés. Aucun stock réel n’a
              été modifié.
            </p>
          </div>
        </div>
      )}
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      {prepared ? (
        <div className="agent-review">
          <h3 ref={reviewHeading} tabIndex={-1}>
            Vérifiez avant de confirmer
          </h3>
          <p className="agent-review-kind">
            {operationNames[prepared.command.kind]} · {lot.id}
          </p>
          <dl className="agent-review-facts">
            <div>
              <dt>Stock avant</dt>
              <dd>
                {prepared.command.kind === "verification"
                  ? "Non vérifié"
                  : `${number(prepared.beforeKg)} kg`}
              </dd>
            </div>
            <div>
              <dt>Stock après</dt>
              <dd>{number(prepared.afterKg)} kg</dd>
            </div>
            <div>
              <dt>Réservations conservées</dt>
              <dd>{number(lot.reservedKg)} kg</dd>
            </div>
            <div>
              <dt>Disponible après</dt>
              <dd>{number(prepared.availableKg)} kg</dd>
            </div>
          </dl>
          {prepared.command.kind === "verification" ? (
            <p className="agent-difference">
              Déclaration : {number(lot.declaredKg)} kg · écart du contrôle :{" "}
              {number(Math.round((prepared.afterKg - lot.declaredKg) * 1000) / 1000)} kg
            </p>
          ) : (
            <p className="agent-difference">
              Variation : {prepared.deltaKg > 0 ? "+" : ""}
              {number(prepared.deltaKg)} kg
            </p>
          )}
          <div className="agent-review-reason">
            <span>Motif</span>
            <p>{prepared.command.reason}</p>
          </div>
          <p className="small-muted">Auteur : {demoAgent.name} · agent de démonstration</p>
          <div className="agent-confirm-note">
            <TriangleAlert size={19} />
            <p>Confirmation locale uniquement. Cette action n’envoie aucune donnée au serveur.</p>
          </div>
          <Button
            type="button"
            variant="accent"
            className="w-full"
            onClick={confirm}
            disabled={saving}
          >
            <Save size={19} />
            {saving ? "Enregistrement…" : "Confirmer la simulation"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full mt-2"
            onClick={() => {
              setPrepared(undefined);
              setError("");
            }}
            disabled={saving}
          >
            Revenir à la saisie
          </Button>
        </div>
      ) : (
        <form onSubmit={prepare}>
          {lot.status === "verified" && (
            <div className="agent-operation-choice">
              {[
                ["correction", "Corriger l’inventaire"],
                ["loss", "Déclarer une perte"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={kind === value}
                  className={kind === value ? "selected" : ""}
                  onClick={() => {
                    setKind(value as OperationKind);
                    setQuantity("");
                    setError("");
                    setSaved(false);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="form-field">
            <label htmlFor="stock-quantity">
              {lot.status === "declared"
                ? "Quantité constatée (kg)"
                : kind === "loss"
                  ? "Quantité perdue (kg)"
                  : "Nouveau stock physique (kg)"}
            </label>
            <input
              id="stock-quantity"
              type="text"
              inputMode="decimal"
              required
              maxLength={13}
              placeholder="Ex. 580"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              aria-describedby="stock-quantity-hint"
            />
            <p id="stock-quantity-hint" className="field-hint">
              {kind === "loss"
                ? "Indiquez la perte à déduire, pas le stock restant."
                : "Indiquez le stock physique total, réservations comprises."}{" "}
              Unité : kg, jusqu’à 3 décimales.
            </p>
          </div>
          {(lot.status === "declared" || kind !== "loss") && (
            <div className="form-field">
              <label htmlFor="stock-method">Méthode de contrôle</label>
              <select
                id="stock-method"
                required
                value={method}
                onChange={(event) => setMethod(event.target.value)}
              >
                <option value="">Choisir une méthode</option>
                {Object.entries(methods).map(([id, label]) => (
                  <option value={id} key={id}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="form-field">
            <label htmlFor="stock-reason">
              {kind === "loss" ? "Cause de la perte" : "Motif et constat du contrôle"}
            </label>
            <textarea
              id="stock-reason"
              rows={3}
              required
              minLength={5}
              maxLength={500}
              placeholder={
                kind === "loss"
                  ? "Ex. Produits abîmés constatés sur place"
                  : "Ex. Quantité confirmée par pesée sur place"
              }
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="stock-proof">
              Référence du contrôle <span>(facultatif)</span>
            </label>
            <input
              id="stock-proof"
              maxLength={160}
              placeholder="Ex. Bon de pesée n° 12"
              value={proof}
              onChange={(event) => setProof(event.target.value)}
            />
            <p className="field-hint">
              Une référence de démonstration. Aucun justificatif n’est téléversé.
            </p>
          </div>
          <Button type="submit" variant="accent" className="w-full mt-6">
            Vérifier le récapitulatif
          </Button>
        </form>
      )}
    </section>
  );
}
