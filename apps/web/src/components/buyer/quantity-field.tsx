"use client";
import { Minus, Plus } from "lucide-react";
import { availableKg, type Lot } from "@/lib/demo/lots";
import { number } from "@/lib/utils";

export function QuantityField({
  lot,
  value,
  onChange,
  error,
}: {
  lot: Lot;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const numeric = Number(value.trim().replace(",", "."));
  function step(direction: number) {
    if (!value || !Number.isFinite(numeric) || numeric < lot.minimumKg) {
      onChange(String(lot.minimumKg));
      return;
    }
    const currentG = Number.isFinite(numeric)
      ? Math.round(numeric * 1000)
      : Math.round(lot.minimumKg * 1000);
    const minimumG = Math.round(lot.minimumKg * 1000);
    const availableG = Math.round(availableKg(lot) * 1000);
    const nextG = Math.min(availableG, Math.max(minimumG, currentG + direction * minimumG));
    onChange(String(nextG / 1000));
  }
  return (
    <div className="buyer-field buyer-quantity-field">
      <label htmlFor="order-quantity">Quantité souhaitée</label>
      <div className="buyer-quantity-control">
        <button
          type="button"
          aria-label="Diminuer la quantité"
          disabled={!value || !Number.isFinite(numeric) || numeric <= lot.minimumKg}
          onClick={() => step(-1)}
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <div>
          <input
            id="order-quantity"
            name="quantity"
            type="text"
            inputMode="decimal"
            maxLength={13}
            required
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={`quantity-hint${error ? " quantity-error" : ""}`}
          />
          <span aria-hidden="true">kg</span>
        </div>
        <button
          type="button"
          aria-label="Augmenter la quantité"
          disabled={numeric + lot.minimumKg > availableKg(lot)}
          onClick={() => step(1)}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
      <p id="quantity-hint" className="buyer-field-hint">
        Minimum {number(lot.minimumKg)} kg · {number(availableKg(lot))} kg disponibles
      </p>
      {error && (
        <p id="quantity-error" className="buyer-field-error">
          {error}
        </p>
      )}
    </div>
  );
}
