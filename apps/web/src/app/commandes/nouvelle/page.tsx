import type { Metadata } from "next";
import { OrderCheckout } from "@/components/buyer/order-checkout";
export const metadata: Metadata = {
  title: "Préparer ma commande",
  robots: { index: false, follow: false },
};
export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ lot?: string; quantite?: string }>;
}) {
  const { lot, quantite } = await searchParams;
  return <OrderCheckout key={lot ?? "empty"} lotId={lot} initialQuantity={quantite} />;
}
