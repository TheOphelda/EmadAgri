import { AgentLots } from "@/components/agent/agent-lots";
export default async function AgentLotsPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string }>;
}) {
  const { statut } = await searchParams;
  return <AgentLots key={statut || "all"} initialStatus={statut} />;
}
