import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MyLots } from "@/components/my-lots";
export const metadata: Metadata = { title: "Mes lots" };
export default function MyLotsPage() {
  return (
    <div className="page-content">
      <div className="page-heading heading-with-action">
        <div>
          <p className="eyebrow">MON ESPACE PRODUCTEUR</p>
          <h1>Mes lots</h1>
          <p>Retrouvez vos stocks et vos brouillons.</p>
        </div>
        <Button asChild variant="accent">
          <Link href="/lots/nouveau">
            <Plus size={19} />
            Nouveau lot
          </Link>
        </Button>
      </div>
      <MyLots />
    </div>
  );
}
