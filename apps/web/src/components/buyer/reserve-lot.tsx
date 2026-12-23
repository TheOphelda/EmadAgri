"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { QuantityField } from "./quantity-field";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/hooks/use-online";
import { validateSelection } from "@/lib/buyer/orders";
import { availableKg } from "@/lib/demo/lots";
import type { AgentLot } from "@/lib/agent/stock";

export function ReserveLot({ lot }: { lot: AgentLot }) {
  const [quantity, setQuantity] = useState(String(lot.minimumKg));
  const [error, setError] = useState<string>();
  const online = useOnline();
  const router = useRouter();
  if (availableKg(lot) < lot.minimumKg)
    return (
      <div className="buyer-unavailable">
        <strong>Ce lot n’est plus disponible à la commande.</strong>
        <p>La quantité restante est inférieure au minimum demandé.</p>
      </div>
    );
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateSelection(lot, { quantity, mode: "pickup", address: "", note: "" });
    setError(errors.quantity);
    if (errors.quantity) {
      document.getElementById("order-quantity")?.focus();
      return;
    }
    if (!navigator.onLine) return;
    router.push(
      `/commandes/nouvelle?lot=${encodeURIComponent(lot.id)}&quantite=${encodeURIComponent(quantity)}`,
    );
  }
  return (
    <form className="buyer-reserve-form" noValidate onSubmit={submit}>
      <QuantityField
        lot={lot}
        value={quantity}
        onChange={(value) => {
          setQuantity(value);
          setError(undefined);
        }}
        error={error}
      />
      <Button type="submit" variant="accent" className="buyer-primary" disabled={!online}>
        Commander ce lot
      </Button>
      <p className="buyer-action-note">
        Vous vérifierez le montant avant de réserver.
        {!online && " Reconnectez-vous pour continuer."}
      </p>
    </form>
  );
}
