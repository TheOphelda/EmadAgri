import type { Metadata } from "next";
import { PaymentsOverview } from "@/components/orders/payments-overview";
export const metadata: Metadata = {
  title: "Encaissements et règlements",
  robots: { index: false, follow: false },
};
export default function PaymentsPage() {
  return <PaymentsOverview role="producer" />;
}
