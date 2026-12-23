import type { Metadata } from "next";
import { OrderDetail } from "@/components/buyer/order-detail";
export const metadata: Metadata = {
  title: "Détail de commande",
  robots: { index: false, follow: false },
};
export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetail key={id} id={id} />;
}
