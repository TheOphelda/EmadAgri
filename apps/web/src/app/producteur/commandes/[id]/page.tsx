import type { Metadata } from "next";
import { ProducerOrderDetail } from "@/components/producer/order-detail";
export const metadata: Metadata = {
  title: "Préparation de commande",
  robots: { index: false, follow: false },
};
export default async function ProducerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProducerOrderDetail key={id} id={id} />;
}
