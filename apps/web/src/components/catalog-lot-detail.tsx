"use client";
import Link from "next/link";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "@/components/stock-state";
import NotFound from "@/app/not-found";
import { BadgeCheck, MapPin } from "lucide-react";
import { ReserveLot } from "@/components/buyer/reserve-lot";
import { ProductVisual } from "@/components/lot-card";
import { availableKg } from "@/lib/demo/lots";
import { money, number } from "@/lib/utils";
export function CatalogLotDetail({ id }: { id: string }) {
  const { lots, loaded, error, refresh } = useDemoStock();
  if (!loaded || error)
    return (
      <div className="page-content">
        <StockState error={error} retry={refresh} />
      </div>
    );
  const lot = lots.find((item) => item.id === id);
  if (!lot || lot.status !== "verified") return <NotFound />;
  return (
    <div className="page-content">
      <Link href="/catalogue" className="back-link">
        Retour au marché
      </Link>
      <article className="detail-layout">
        <div className="detail-photo">
          <ProductVisual lot={lot} large />
          <span className="image-caption">Visuel d’illustration</span>
        </div>
        <div className="detail-content">
          <span className="status-badge verified">
            <BadgeCheck size={15} />
            Stock vérifié
          </span>
          <h1>{lot.product}</h1>
          <p className="detail-variety">{lot.variety}</p>
          <p className="location-line muted">
            <MapPin size={17} />
            {lot.town}, {lot.region}
          </p>
          <p className="detail-price">
            {money(lot.pricePerKg)}
            <span> / kg</span>
          </p>
          <ReserveLot key={lot.id} lot={lot} />
          <details className="buyer-stock-details">
            <summary>Informations sur le stock</summary>
            <dl className="detail-facts">
              <div>
                <dt>Disponible</dt>
                <dd>{number(availableKg(lot))} kg</dd>
              </div>
              <div>
                <dt>Commande minimale</dt>
                <dd>{number(lot.minimumKg)} kg</dd>
              </div>
              <div>
                <dt>Stock vérifié</dt>
                <dd>{number(lot.verifiedKg)} kg</dd>
              </div>
              <div>
                <dt>Déjà réservés</dt>
                <dd>{number(lot.reservedKg)} kg</dd>
              </div>
            </dl>
          </details>
          <div className="producer-row">
            <span className="avatar small">
              {lot.producer
                .split(" ")
                .map((s) => s[0])
                .join("")}
            </span>
            <div>
              <span className="small-muted">Producteur · profil fictif</span>
              <strong>{lot.producer}</strong>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
