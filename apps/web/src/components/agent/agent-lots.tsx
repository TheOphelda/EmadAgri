"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { demoAgent, inAgentSector } from "@/lib/agent/stock";
import { StockState } from "@/components/stock-state";
import { AgentDemoNotice, AgentHeading, AgentLotRow } from "./agent-shared";

export function AgentLots({ initialStatus }: { initialStatus?: string }) {
  const { lots, loaded, error, refresh } = useDemoStock();
  const [status, setStatus] = useState(
    initialStatus === "declared" || initialStatus === "verified" ? initialStatus : "all",
  );
  const [producer, setProducer] = useState("");
  const [query, setQuery] = useState("");
  const normalized = query
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
  const filtered = lots.filter(
    (lot) =>
      inAgentSector(lot) &&
      (status === "all" || lot.status === status) &&
      (!producer || lot.producer === producer) &&
      `${lot.id} ${lot.product} ${lot.producer} ${lot.town}`
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .includes(normalized),
  );
  return (
    <div className="page-content">
      <AgentHeading
        title="Les lots de mon secteur"
        description="Retrouvez un producteur, contrôlez son lot et suivez son stock."
      />
      <AgentDemoNotice />
      <div className="agent-search">
        <div className="search-field">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            aria-label="Rechercher un lot ou un producteur"
            placeholder="Produit, producteur, référence…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="agent-producer">Producteur</label>
          <select
            id="agent-producer"
            value={producer}
            onChange={(event) => setProducer(event.target.value)}
          >
            <option value="">Tous mes producteurs</option>
            {demoAgent.producers.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="category-list" aria-label="Statut des lots">
        {[
          ["all", "Tous"],
          ["declared", "À vérifier"],
          ["verified", "Vérifiés"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            className={status === value ? "selected" : ""}
            onClick={() => setStatus(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {!loaded || error ? (
        <StockState error={error} retry={refresh} />
      ) : (
        <>
          <p className="agent-results" role="status">
            {filtered.length} lot{filtered.length !== 1 ? "s" : ""} dans votre sélection
          </p>
          <div className="agent-lot-list">
            {filtered.map((lot) => (
              <AgentLotRow key={lot.id} lot={lot} />
            ))}
          </div>
          {!filtered.length && (
            <div className="empty-state compact">
              <Search size={30} />
              <h2>Aucun lot trouvé</h2>
              <p>Modifiez le produit, le producteur ou le statut.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
