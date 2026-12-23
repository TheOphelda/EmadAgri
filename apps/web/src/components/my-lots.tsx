"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { liveQuery } from "dexie";
import { BadgeCheck, Clock3, FilePenLine, HardDrive, Trash2 } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "./stock-state";
import { deleteDraft, listDrafts, type LotDraft } from "@/lib/drafts";
import { number } from "@/lib/utils";
import { Button } from "./ui/button";

export function MyLots() {
  const stock = useDemoStock();
  const ownLots = stock.lots.filter((lot) => lot.producer === "Moussa Ndiaye");
  const [drafts, setDrafts] = useState<LotDraft[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [toDelete, setToDelete] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const subscription = liveQuery(listDrafts).subscribe({
      next(items) {
        setDrafts(items);
        setLoaded(true);
        setError("");
      },
      error() {
        setLoaded(true);
        setError("Impossible de lire les brouillons de cet appareil.");
      },
    });
    return () => subscription.unsubscribe();
  }, []);
  async function remove(id: string) {
    setDeleting(true);
    try {
      await deleteDraft(id);
      setDrafts((items) => items.filter((item) => item.id !== id));
      setToDelete(undefined);
      setError("");
      requestAnimationFrame(() => document.getElementById("drafts-title")?.focus());
    } catch {
      setError("La suppression a échoué. Réessayez.");
    } finally {
      setDeleting(false);
    }
  }
  return (
    <>
      <section aria-labelledby="registered-lots">
        <div className="section-heading">
          <h2 id="registered-lots">Mes lots de démonstration</h2>
          <span className="count-badge">{ownLots.length}</span>
        </div>
        {!stock.loaded || stock.error ? (
          <StockState error={stock.error} retry={stock.refresh} />
        ) : (
          <div className="own-lots">
            {ownLots.map((lot) => (
              <article key={lot.id} className="own-lot">
                <div className="own-lot-icon">
                  {lot.status === "verified" ? <BadgeCheck size={26} /> : <Clock3 size={26} />}
                </div>
                <div className="own-lot-info">
                  <h3>{lot.product}</h3>
                  <p>
                    {lot.id} · {lot.town}
                  </p>
                  <strong>{number(lot.declaredKg)} kg déclarés</strong>
                  {lot.status === "verified" && (
                    <p>
                      {number(lot.verifiedKg)} kg vérifiés · {number(lot.reservedKg)} kg réservés
                    </p>
                  )}
                </div>
                <div className="own-lot-status">
                  <span
                    className={`status-badge ${lot.status === "verified" ? "verified" : "pending"}`}
                  >
                    {lot.status === "verified" ? "Vérifié" : "À vérifier"}
                  </span>
                  {lot.status === "verified" ? (
                    <Link className="text-link" href={`/catalogue/${lot.id}`}>
                      Voir le lot
                    </Link>
                  ) : (
                    <span className="small-muted">Non publié</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <section aria-labelledby="drafts-title" className="draft-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SUR CET APPAREIL</p>
            <h2 id="drafts-title" tabIndex={-1}>
              Mes brouillons
            </h2>
          </div>
          <HardDrive size={23} className="text-primary" />
        </div>
        <p className="muted mb-5">Ces lots ne sont pas encore envoyés à EMAD AGRI.</p>
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        {!loaded && <p role="status">Chargement des brouillons…</p>}
        {loaded && !error && !drafts.length && (
          <div className="empty-state compact">
            <FilePenLine size={32} />
            <h3>Aucun brouillon pour le moment</h3>
            <p>Enregistrez un lot pour reprendre sa saisie plus tard, même hors connexion.</p>
            <Button asChild variant="outline">
              <Link href="/lots/nouveau">Déclarer mon premier lot</Link>
            </Button>
          </div>
        )}
        <div className="draft-list">
          {drafts.map((draft) => (
            <article className="draft-card" key={draft.id}>
              <div className="draft-card-heading">
                <h3>{draft.product}</h3>
                <span className="status-badge local">Brouillon local</span>
              </div>
              <p>
                {number(Number(draft.quantity) * (draft.unit === "t" ? 1000 : 1))} kg · {draft.town}
              </p>
              <p className="small-muted">
                Enregistré le{" "}
                {new Intl.DateTimeFormat("fr-SN", {
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Africa/Dakar",
                }).format(new Date(draft.updatedAt))}
              </p>
              <div className="draft-actions">
                <Button asChild variant="outline">
                  <Link href={`/lots/nouveau?brouillon=${encodeURIComponent(draft.id)}`}>
                    <FilePenLine size={17} />
                    Reprendre
                  </Link>
                </Button>
                <button
                  type="button"
                  className="icon-button delete-button"
                  aria-label={`Supprimer le brouillon de ${draft.product}`}
                  onClick={() => setToDelete(draft.id)}
                >
                  <Trash2 size={19} />
                </button>
              </div>
              {toDelete === draft.id && (
                <div className="delete-confirm">
                  <p>Supprimer ce brouillon de cet appareil ?</p>
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setToDelete(undefined)}
                      disabled={deleting}
                    >
                      Annuler
                    </Button>
                    <Button type="button" onClick={() => remove(draft.id)} disabled={deleting}>
                      {deleting ? "Suppression…" : "Confirmer"}
                    </Button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
