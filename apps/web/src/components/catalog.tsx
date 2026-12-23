"use client";
import { useState } from "react";
import { Search, SlidersHorizontal, Sprout } from "lucide-react";
import { LotCard } from "./lot-card";
import { products } from "@/lib/demo/lots";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "./stock-state";
import { Button } from "./ui/button";

export function Catalog() {
  const { lots, loaded, error, refresh } = useDemoStock();
  const catalogLots = lots.filter(
    (lot) => lot.status === "verified" && lot.verifiedKg > lot.reservedKg,
  );
  const [query, setQuery] = useState("");
  const [product, setProduct] = useState("Tous");
  const [region, setRegion] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const normalized = query
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
  const filtered = catalogLots.filter(
    (lot) =>
      (product === "Tous" || product === lot.product) &&
      (!region || lot.region === region) &&
      `${lot.product} ${lot.variety} ${lot.town} ${lot.region}`
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .includes(normalized),
  );
  function reset() {
    setQuery("");
    setProduct("Tous");
    setRegion("");
  }
  if (!loaded || error) return <StockState error={error} retry={refresh} />;
  return (
    <>
      <div className="search-row">
        <div className="search-field">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            aria-label="Rechercher un produit ou une localité"
            placeholder="Un produit, une localité…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          className="filter-button"
          aria-label="Filtrer par région"
          aria-expanded={filtersOpen}
          aria-controls="region-filter"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <SlidersHorizontal size={21} />
          {region && <span className="sr-only">Filtre actif</span>}
        </button>
      </div>
      {filtersOpen && (
        <div id="region-filter" className="filter-panel">
          <label htmlFor="region">Région</label>
          <select id="region" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">Toutes les régions</option>
            {["Dakar", "Saint-Louis", "Thiès"].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
      )}
      <div className="category-list" aria-label="Filtrer par produit">
        {["Tous", ...products].map((name) => (
          <button
            key={name}
            aria-pressed={product === name}
            onClick={() => setProduct(name)}
            className={product === name ? "selected" : ""}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="results-heading">
        <p role="status">
          {filtered.length} lot{filtered.length > 1 ? "s" : ""} disponible
          {filtered.length > 1 ? "s" : ""}
          {region && ` · ${region}`}
        </p>
        <span>
          <Sprout size={15} />
          Du Sénégal
        </span>
      </div>
      {filtered.length ? (
        <div className="catalog-grid">
          {filtered.map((lot) => (
            <LotCard key={lot.id} lot={lot} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={36} />
          <h2>Aucun lot trouvé</h2>
          <p>Essayez un autre produit ou une autre région.</p>
          <Button variant="outline" onClick={reset}>
            Réinitialiser les filtres
          </Button>
        </div>
      )}
    </>
  );
}
