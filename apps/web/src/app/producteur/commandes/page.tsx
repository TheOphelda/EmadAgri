import type { Metadata } from "next";
import { ProducerOrdersList } from "@/components/producer/orders-list";
export const metadata: Metadata = {
  title: "Commandes reçues",
  robots: { index: false, follow: false },
};
export default function ProducerOrdersPage() {
  return <ProducerOrdersList />;
}
