import type { Metadata } from "next";
import { BuyerDashboard } from "@/components/buyer/dashboard";
export const metadata: Metadata = {
  title: "Mon espace acheteur",
  robots: { index: false, follow: false },
};
export default function BuyerHome() {
  return <BuyerDashboard />;
}
