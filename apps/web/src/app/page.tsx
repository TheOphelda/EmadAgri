import type { Metadata } from "next";
import { ProducerDashboard } from "@/components/producer/dashboard";
export const metadata: Metadata = {
  title: "Tableau de bord producteur",
  robots: { index: false, follow: false },
};
export default function Home() {
  return <ProducerDashboard />;
}
