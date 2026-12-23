"use client";
import Link from "next/link";
import { BadgeCheck, ClipboardCheck, History, MapPin } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { demoAgent, inAgentSector } from "@/lib/agent/stock";
import { StockState } from "@/components/stock-state";
import { AgentDemoNotice, AgentHeading, AgentLotRow, StockTimeline } from "./agent-shared";
import { Button } from "@/components/ui/button";

export function AgentDashboard() {
  const { lots, events, loaded, error, refresh } = useDemoStock();
  const sector = lots.filter(inAgentSector);
  const pending = sector.filter((lot) => lot.status === "declared");
  return (
    <div className="page-content">
      <AgentHeading
        title="Ma tournée terrain"
        description={`Bonjour ${demoAgent.name.split(" ")[0]}, retrouvez les contrôles de votre secteur.`}
      />
      <AgentDemoNotice />
      <section className="agent-welcome">
        <div>
          <span className="agent-welcome-kicker">
            <MapPin size={15} />
            SECTEUR DE DÉMONSTRATION
          </span>
          <h2>
            Au plus près
            <br />
            des producteurs.
          </h2>
          <p>{demoAgent.sector} · région de Thiès</p>
          <Button asChild variant="accent">
            <Link href="/agent/lots">
              <ClipboardCheck size={18} />
              Consulter les lots
            </Link>
          </Button>
        </div>
        <ShieldArtwork />
      </section>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <>
          <div className="agent-stats">
            <Link href="/agent/lots?statut=declared">
              <ClockIcon />
              <strong>{pending.length}</strong>
              <span>À vérifier</span>
            </Link>
            <Link href="/agent/lots?statut=verified">
              <BadgeCheck size={23} />
              <strong>{sector.filter((lot) => lot.status === "verified").length}</strong>
              <span>Lots vérifiés</span>
            </Link>
            <Link href="/agent/historique">
              <History size={23} />
              <strong>{events.length}</strong>
              <span>Opérations locales</span>
            </Link>
          </div>
          <section>
            <div className="section-heading">
              <h2>À contrôler en priorité</h2>
              <Link href="/agent/lots" className="text-link">
                Tous les lots
              </Link>
            </div>
            <div className="agent-lot-list">
              {pending.length ? (
                pending.map((lot) => <AgentLotRow key={lot.id} lot={lot} />)
              ) : (
                <div className="empty-state compact">
                  <BadgeCheck size={30} />
                  <h3>Les contrôles sont à jour</h3>
                  <p>Aucun lot déclaré ne reste à vérifier dans cette simulation.</p>
                </div>
              )}
            </div>
          </section>
          <section>
            <div className="section-heading">
              <h2>Dernières opérations</h2>
              <Link href="/agent/historique" className="text-link">
                Historique
              </Link>
            </div>
            <StockTimeline events={events.slice(0, 2)} />
          </section>
        </>
      )}
    </div>
  );
}
function ClockIcon() {
  return <ClipboardCheck size={23} />;
}
function ShieldArtwork() {
  return (
    <div className="agent-welcome-art" aria-hidden="true">
      <ClipboardCheck size={100} strokeWidth={1.3} />
      <span>
        <BadgeCheck size={30} />
      </span>
    </div>
  );
}
