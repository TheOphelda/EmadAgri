import { ProductVisual } from "@/components/lot-card";
import type { DemoOrder } from "@/lib/buyer/types";
import { number } from "@/lib/utils";

export function OrderProduct({
  product,
  quantityKg,
}: {
  product: DemoOrder["product"];
  quantityKg?: number;
}) {
  return (
    <div className="buyer-product-row">
      <div className="buyer-product-thumb">
        <ProductVisual lot={product} />
      </div>
      <div>
        <h2>{product.product}</h2>
        <p>{product.variety}</p>
        <span>
          {product.producer} · {product.town}
        </span>
        {quantityKg !== undefined && <strong>{number(quantityKg)} kg</strong>}
      </div>
    </div>
  );
}
export function OrderStatus({ status }: { status: DemoOrder["status"] }) {
  return (
    <span className={`buyer-status ${status}`}>
      {status === "reserved" ? "Réservée" : "Annulée"}
    </span>
  );
}
export const orderDate = (value: string) =>
  new Intl.DateTimeFormat("fr-SN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Dakar",
  }).format(new Date(value));
