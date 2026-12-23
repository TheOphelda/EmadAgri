import { AgentLotDetail } from "@/components/agent/agent-lot-detail";
export default async function AgentLotPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AgentLotDetail id={id} />;
}
