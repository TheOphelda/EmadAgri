import type { Metadata } from "next";
import { Catalog } from "@/components/catalog";
export const metadata: Metadata = { title: "Le marché" };
export default function CatalogPage() {
  return (
    <div className="page-content">
      <div className="buyer-heading">
        <h1>Le marché local</h1>
        <p>Choisissez un lot vérifié et préparez votre commande.</p>
      </div>
      <Catalog />
    </div>
  );
}
