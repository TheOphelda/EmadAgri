"use client";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { resetDemoStock } from "@/lib/agent/stock";
import { StockState } from "@/components/stock-state";
import { Button } from "@/components/ui/button";
import { AgentDemoNotice, AgentHeading, StockTimeline } from "./agent-shared";

export function AgentHistory() {
  const { events, loaded, error, refresh } = useDemoStock();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  async function reset() {
    setBusy(true);
    setResetError("");
    try {
      await resetDemoStock();
      await refresh();
      setConfirm(false);
    } catch {
      setResetError("La réinitialisation a échoué. Réessayez.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-content">
      <AgentHeading
        title="Historique des opérations"
        description="Chaque contrôle conserve son auteur, son motif et les quantités avant et après."
      />
      <AgentDemoNotice />
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <>
          <StockTimeline events={events} />
          <section className="agent-reset">
            <h2>Recommencer la démonstration</h2>
            <p>
              Rétablit les stocks fictifs de départ et efface l’historique et les commandes de cette
              simulation. Vos brouillons de déclaration sont conservés.
            </p>
            {resetError && (
              <p role="alert" className="error-message">
                {resetError}
              </p>
            )}
            {confirm ? (
              <div className="delete-confirm">
                <p>
                  Effacer les commandes et l’historique de démonstration, puis rétablir les stocks ?
                </p>
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setConfirm(false)}
                  >
                    Annuler
                  </Button>
                  <Button type="button" disabled={busy} onClick={reset}>
                    {busy ? "Réinitialisation…" : "Confirmer la réinitialisation"}
                  </Button>
                </div>
              </div>
            ) : (
              <Button type="button" variant="outline" onClick={() => setConfirm(true)}>
                <RotateCcw size={17} />
                Réinitialiser la simulation
              </Button>
            )}
          </section>
        </>
      )}
    </div>
  );
}
