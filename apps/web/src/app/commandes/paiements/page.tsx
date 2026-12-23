import type { Metadata } from "next";
import { PaymentsOverview } from "@/components/orders/payments-overview";
export const metadata: Metadata = {
  title: "Mes paiements",
  robots: { index: false, follow: false },
};
export default function PaymentsPage() {
  return <PaymentsOverview role="buyer" />;
}
