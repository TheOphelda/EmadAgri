"use client";
import { Button } from "@/components/ui/button";
export function StockState({ error, retry }: { error?: string; retry: () => void }) {
  return error ? (
    <div className="error-message" role="alert">
      <p>{error}</p>
      <Button type="button" variant="outline" onClick={retry} className="mt-3">
        Réessayer
      </Button>
    </div>
  ) : (
    <p className="loading-panel" role="status">
      Chargement de la simulation locale…
    </p>
  );
}
