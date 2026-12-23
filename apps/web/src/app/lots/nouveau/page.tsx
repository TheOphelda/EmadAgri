import type { Metadata } from "next";
import Link from "next/link";
import { LotForm } from "@/components/lot-form";
export const metadata: Metadata = { title: "Déclarer un lot" };
export default async function NewLot({
  searchParams,
}: {
  searchParams: Promise<{ brouillon?: string }>;
}) {
  const { brouillon } = await searchParams;
  return (
    <div className="page-content">
      <Link href="/mes-lots" className="back-link">
        Retour à mes lots
      </Link>
      <div className="page-heading">
        <p className="eyebrow">MON ESPACE PRODUCTEUR</p>
        <h1>{brouillon ? "Reprendre mon brouillon" : "Déclarer un lot"}</h1>
        <p>Renseignez le produit, la quantité, le prix et le lieu de stockage.</p>
      </div>
      <LotForm key={brouillon ?? "nouveau"} draftId={brouillon} />
    </div>
  );
}
