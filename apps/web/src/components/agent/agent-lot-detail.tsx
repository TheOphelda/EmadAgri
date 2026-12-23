"use client";
import Link from "next/link";
import { MapPin, UserRound } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { inAgentSector } from "@/lib/agent/stock";
import { availableKg } from "@/lib/demo/lots";
import { number } from "@/lib/utils";
import { StockState } from "@/components/stock-state";
import { AgentDemoNotice, StockTimeline } from "./agent-shared";
import { StockOperationForm } from "./stock-operation-form";

export function AgentLotDetail({ id }: { id: string }) {
  const { lots, events, loaded, error, refresh } = useDemoStock();
  if (!loaded || error)
    return (
      <div className="page-content">
        <StockState error={error} retry={refresh} />
      </div>
    );
  const lot = lots.find((item) => item.id === id);
  if (!lot || !inAgentSector(lot))
    return (
      <div className="page-content empty-state">
        <h1>Lot indisponible dans ce secteur</h1>
        <p>Retrouvez les lots des producteurs du secteur de démonstration.</p>
        <Link href="/agent/lots" className="text-link">
          Retour aux lots du secteur
        </Link>
      </div>
    );
  return (
    <div className="page-content">
      <Link href="/agent/lots" className="back-link">
        Retour aux lots du secteur
      </Link>
      <div className="agent-detail-heading">
        <div>
          <p className="eyebrow">CONTRÔLE TERRAIN · {lot.id}</p>
          <h1>{lot.product}</h1>
          <p className="location-line muted">
            <MapPin size={16} />
            {lot.town}, {lot.region}
          </p>
        </div>
        <span className={`status-badge ${lot.status === "declared" ? "pending" : "verified"}`}>
          {lot.status === "declared" ? "À vérifier" : lot.verifiedKg === 0 ? "Épuisé" : "Vérifié"}
        </span>
      </div>
      <AgentDemoNotice />
      <div className="agent-owner">
        <span className="avatar small">
          <UserRound size={20} />
        </span>
        <div>
          <span>Producteur propriétaire</span>
          <strong>{lot.producer}</strong>
        </div>
      </div>
      <dl className="agent-stock-grid">
        <div>
          <dt>Déclaré au départ</dt>
          <dd>
            {number(lot.declaredKg)} <small>kg</small>
          </dd>
        </div>
        <div>
          <dt>Stock physique vérifié</dt>
          <dd>
            {lot.status === "declared" ? (
              "À contrôler"
            ) : (
              <>
                {number(lot.verifiedKg)} <small>kg</small>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Réservé</dt>
          <dd>
            {number(lot.reservedKg)} <small>kg</small>
          </dd>
        </div>
        <div className="stock-available">
          <dt>Disponible vérifié</dt>
          <dd>
            {lot.status === "declared" ? (
              "Non publié"
            ) : (
              <>
                {number(availableKg(lot))} <small>kg</small>
              </>
            )}
          </dd>
        </div>
      </dl>
      <div className="agent-detail-columns">
        <StockOperationForm key={lot.id} lot={lot} refresh={refresh} />
        <section className="agent-lot-history">
          <div className="section-heading">
            <h2>Historique de ce lot</h2>
          </div>
          <StockTimeline events={events.filter((event) => event.lotId === lot.id)} />
        </section>
      </div>
    </div>
  );
}
