import type { Metadata } from "next";
import { OrdersList } from "@/components/buyer/orders-list";
export const metadata: Metadata = {
  title: "Mes commandes",
  robots: { index: false, follow: false },
};
export default function OrdersPage() {
  return <OrdersList />;
}
