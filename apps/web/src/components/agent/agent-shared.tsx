import Link from "next/link";
import { BadgeCheck, Clock3, MapPin, ShieldCheck } from "lucide-react";
import type { Lot } from "@/lib/demo/lots";
import { availableKg } from "@/lib/demo/lots";
import { number } from "@/lib/utils";
import { demoAgent, operationNames, type StockEvent } from "@/lib/agent/stock";

export function AgentHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="page-heading">
      <p className="eyebrow">ESPACE AGENT · {demoAgent.sector.toUpperCase()}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
export function AgentDemoNotice() {
  return (
    <div className="agent-demo-notice">
      <ShieldCheck size={21} aria-hidden="true" />
      <p>
        <strong>Simulation sur cet appareil.</strong> Les opérations portent sur des lots fictifs.
        Elles ne sont ni envoyées à EMAD AGRI ni appliquées à un stock réel.
      </p>
    </div>
  );
}
export function AgentLotRow({ lot }: { lot: Lot }) {
  const verified = lot.status === "verified";
  return (
    <Link className="agent-lot-row" href={`/agent/lots/${lot.id}`}>
      <div className={`agent-row-icon ${verified ? "" : "orange"}`}>
        {verified ? (
          <BadgeCheck size={25} aria-hidden="true" />
        ) : (
          <Clock3 size={25} aria-hidden="true" />
        )}
      </div>
      <div className="agent-row-content">
        <span className="agent-row-reference">{lot.id}</span>
        <h3>{lot.product}</h3>
        <p>{lot.producer}</p>
        <span className="agent-row-location">
          <MapPin size={13} aria-hidden="true" />
          {lot.town}
        </span>
      </div>
      <div className="agent-row-right">
        <span className={`status-badge ${verified ? "verified" : "pending"}`}>
          {verified ? (lot.verifiedKg === 0 ? "Épuisé" : "Vérifié") : "À vérifier"}
        </span>
        <strong>{number(verified ? availableKg(lot) : lot.declaredKg)} kg</strong>
        <span>{verified ? "disponibles" : "déclarés"}</span>
      </div>
    </Link>
  );
}
export function StockTimeline({ events }: { events: StockEvent[] }) {
  if (!events.length)
    return (
      <div className="empty-state compact">
        <Clock3 size={30} aria-hidden="true" />
        <h3>Aucune opération locale</h3>
        <p>Les vérifications et mises à jour confirmées apparaîtront ici.</p>
      </div>
    );
  return (
    <ol className="stock-timeline">
      {events.map((event) => (
        <li key={event.id}>
          <span className="timeline-marker" aria-hidden="true">
            {event.kind === "verification" ? <BadgeCheck size={18} /> : <Clock3 size={18} />}
          </span>
          <article>
            <div className="timeline-title">
              <h3>{operationNames[event.kind]}</h3>
              <span className="status-badge local">Locale</span>
            </div>
            <p className="timeline-reference">
              {event.lotId} · {event.product} · {event.producer}
            </p>
            <p className="timeline-quantity">
              {event.beforeStatus === "declared" ? "Non vérifié" : `${number(event.beforeKg)} kg`}
              <span> → </span>
              <strong>{number(event.afterKg)} kg</strong>
            </p>
            <p className="timeline-reason">{event.reason}</p>
            {event.method && (
              <p className="small-muted">
                Méthode : {event.method === "weighing" ? "pesée sur place" : "inventaire physique"}
              </p>
            )}
            {event.proof && <p className="small-muted">Référence : {event.proof}</p>}
            <p className="timeline-author">
              {event.authorName} ·{" "}
              {event.authorRole === "producer"
                ? "producteur de démonstration"
                : "agent de démonstration"}
            </p>
            {event.reservedAfterKg !== undefined && (
              <p className="small-muted">
                Réservé : {number(event.reservedKg)} kg avant · {number(event.reservedAfterKg)} kg
                après
              </p>
            )}
            <time dateTime={event.createdAt}>
              {new Intl.DateTimeFormat("fr-SN", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Africa/Dakar",
              }).format(new Date(event.createdAt))}{" "}
              · heure de Dakar
            </time>
          </article>
        </li>
      ))}
    </ol>
  );
}
