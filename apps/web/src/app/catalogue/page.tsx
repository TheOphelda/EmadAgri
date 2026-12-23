import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Catalog } from "@/components/catalog";
export const metadata: Metadata = { title: "Le marché" };
export default function CatalogPage() {
  return (
    <div className="page-content">
      <div className="page-heading">
        <p className="eyebrow">DU CHAMP AU MARCHÉ</p>
        <h1>Le marché local</h1>
        <p>Des produits de chez nous, des stocks vérifiés.</p>
      </div>
      <div className="trust-line">
        <ShieldCheck size={18} />
        Les quantités affichées excluent les réservations.
      </div>
      <Catalog />
    </div>
  );
}
