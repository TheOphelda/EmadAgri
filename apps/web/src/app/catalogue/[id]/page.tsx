import { notFound } from "next/navigation";
import { demoLots } from "@/lib/demo/lots";
import { CatalogLotDetail } from "@/components/catalog-lot-detail";
export function generateStaticParams() {
  return demoLots.map(({ id }) => ({ id }));
}
export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!demoLots.some((lot) => lot.id === id)) notFound();
  return <CatalogLotDetail id={id} />;
}
