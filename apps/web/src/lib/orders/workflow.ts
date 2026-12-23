import type { DemoOrder, OrderActivity, OrderStage } from "@/lib/buyer/types";

export const orderLabels: Record<OrderStage, string> = {
  reserved: "Réservée",
  confirmed: "Confirmée",
  preparing: "En préparation",
  ready: "Prête",
  awaiting_receipt: "Remise à confirmer",
  in_delivery: "En livraison",
  delivered: "Réception confirmée",
  cancelled: "Annulée",
};
export const activityLabels: Record<OrderStage, string> = {
  reserved: "Réservation locale enregistrée",
  confirmed: "Commande confirmée par le producteur",
  preparing: "Préparation démarrée",
  ready: "Commande prête",
  awaiting_receipt: "Remise au retrait enregistrée",
  in_delivery: "Départ en livraison enregistré",
  delivered: "Réception confirmée par l’acheteur",
  cancelled: "Réservation annulée, quantité libérée",
};
export const orderVersion = (order: DemoOrder) => order.version ?? 1;
const activityTitles: Record<NonNullable<OrderActivity["kind"]>, string> = {
  delivery_proposed: "Livraison proposée",
  delivery_accepted: "Organisation et frais acceptés",
  delivery_change_requested: "Modification de livraison demandée",
  payment_declared: "Versement déclaré par l’acheteur",
  payment_recorded: "Encaissement saisi par le producteur",
  payment_confirmed: "Encaissement confirmé en démo",
  payment_rejected: "Déclaration de paiement refusée",
};
export function activityTitle(event: OrderActivity) {
  return event.kind ? activityTitles[event.kind] : undefined;
}
export function orderActivities(order: DemoOrder): OrderActivity[] {
  if (order.activities?.length) return order.activities;
  const events: OrderActivity[] = [
    {
      id: `${order.id}-created`,
      status: "reserved",
      at: order.createdAt,
      actorId: order.buyerId,
      actorName: "Acheteur de démonstration",
      role: "buyer",
      note: "",
    },
  ];
  if (order.cancelledAt)
    events.push({
      id: `${order.id}-cancelled`,
      status: "cancelled",
      at: order.cancelledAt,
      actorId: order.buyerId,
      actorName: "Acheteur de démonstration",
      role: "buyer",
      note: order.cancellationReason ?? "",
    });
  return events;
}
