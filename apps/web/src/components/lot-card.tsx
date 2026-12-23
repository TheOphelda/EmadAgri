import Image from "next/image";
import Link from "next/link";
import { useId } from "react";
import { BadgeCheck, MapPin, Package } from "lucide-react";
import { availableKg, type Lot } from "@/lib/demo/lots";
import { money, number } from "@/lib/utils";

export function ProductVisual({
  lot,
  large = false,
}: {
  lot: Pick<Lot, "product" | "image">;
  large?: boolean;
}) {
  const gradientId = useId();
  return (
    <div
      className={`product-visual ${large ? "large" : ""} ${lot.product === "Oignons" ? "onion-visual" : ""}`}
    >
      {lot.image ? (
        <Image
          src={lot.image}
          alt={`Illustration : ${lot.product.toLowerCase()}`}
          fill
          sizes={large ? "(max-width: 640px) 100vw, 500px" : "(max-width: 640px) 45vw, 260px"}
          className="object-cover"
        />
      ) : (
        <svg viewBox="0 0 240 170" aria-label="Illustration d’oignons" role="img">
          <defs>
            <radialGradient id={gradientId} cx="35%" cy="30%">
              <stop stopColor="#e6c8c7" />
              <stop offset=".65" stopColor="#b77a89" />
              <stop offset="1" stopColor="#82536c" />
            </radialGradient>
          </defs>
          <ellipse cx="122" cy="143" rx="80" ry="10" fill="#704355" opacity=".12" />
          <path d="M138 24 Q145 5 164 5 Q157 24 145 30" fill="#70894b" />
          <path
            d="M132 26 C117 58 85 62 85 100 C85 151 181 153 183 103 C185 67 151 54 145 26Z"
            fill={`url(#${gradientId})`}
          />
          <path
            d="M140 35 Q114 98 135 142 M147 39 Q171 104 147 142"
            fill="none"
            stroke="#e8bfbd"
            strokeWidth="2"
            opacity=".65"
          />
          <path
            d="M78 53 C64 76 35 78 35 111 C35 148 108 153 111 113 C113 83 89 74 87 54Z"
            fill={`url(#${gradientId})`}
          />
          <path
            d="M82 60 Q59 112 78 146 M88 65 Q101 114 88 145"
            fill="none"
            stroke="#efd1cd"
            opacity=".7"
          />
          <path d="M78 54 Q66 37 77 27 Q85 40 87 54" fill="#7b8d53" />
        </svg>
      )}
    </div>
  );
}

export function LotCard({ lot }: { lot: Lot }) {
  return (
    <Link href={`/catalogue/${lot.id}`} className="lot-card">
      <div className="lot-card-image">
        <ProductVisual lot={lot} />
        <span className="verified-overlay">
          <BadgeCheck size={14} aria-hidden="true" />
          Stock vérifié
        </span>
      </div>
      <div className="lot-card-body">
        <p className="lot-location">
          <MapPin size={13} aria-hidden="true" />
          {lot.town}
        </p>
        <h3>{lot.product}</h3>
        <p className="lot-variety">{lot.variety}</p>
        <p className="lot-price">
          {money(lot.pricePerKg)} <span>/ kg</span>
        </p>
        <p className="lot-quantity">
          <Package size={14} aria-hidden="true" />
          {number(availableKg(lot))} kg disponibles
        </p>
      </div>
    </Link>
  );
}
