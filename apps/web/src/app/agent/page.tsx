import type { Metadata } from "next";
import { AgentDashboard } from "@/components/agent/agent-dashboard";
export const metadata: Metadata = {
  title: "Espace agent — démonstration",
  robots: { index: false, follow: false },
};
export default function AgentPage() {
  return <AgentDashboard />;
}
