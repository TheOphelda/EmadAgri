import { demoStockDatabase, notifyStockChange } from "@/lib/agent/stock";
import type { DemoOrder, OrderStage } from "@/lib/buyer/types";
import { orderActivities, orderVersion } from "@/lib/orders/workflow";

export const demoProducer = { id: "PRODUCER-DEMO-01", name: "Moussa Ndiaye" };
export const isProducerOrder = (order: DemoOrder) => order.product.producer === demoProducer.name;
export type ProducerAction = "confirm" | "prepare" | "ready" | "decline";
export type ProducerCommand = {
  id: string;
  orderId: string;
  expectedVersion: number;
  action: ProducerAction;
  note: string;
};
export class ProducerOrderError extends Error {}
export const producerActions: Record<
  ProducerAction,
  {
    from: OrderStage;
    to: OrderStage;
    label: string;
    confirm: string;
    title: string;
    description: string;
  }
> = {
  confirm: {
    from: "reserved",
    to: "confirmed",
    label: "Confirmer la commande",
    confirm: "Oui, confirmer la commande",
    title: "Confirmer cette commande ?",
    description: "Vous acceptez la quantité et le montant des produits. Le stock reste réservé.",
  },
  prepare: {
    from: "confirmed",
    to: "preparing",
    label: "Démarrer la préparation",
    confirm: "Oui, démarrer la préparation",
    title: "Démarrer la préparation ?",
    description:
      "Le suivi acheteur indiquera que vous préparez les produits. La quantité réservée ne change pas.",
  },
  ready: {
    from: "preparing",
    to: "ready",
    label: "Marquer comme prête",
    confirm: "Oui, la commande est prête",
    title: "La commande est-elle prête ?",
    description:
      "Confirmez que toute la quantité est préparée. Cela ne valide ni une remise au client, ni un paiement.",
  },
  decline: {
    from: "reserved",
    to: "cancelled",
    label: "Refuser la commande",
    confirm: "Confirmer le refus",
    title: "Refuser cette commande ?",
    description:
      "La réservation de cette commande sera libérée. Les autres réservations du lot seront conservées.",
  },
};
export function nextProducerAction(order: DemoOrder): ProducerAction | undefined {
  return order.status === "reserved"
    ? "confirm"
    : order.status === "confirmed"
      ? "prepare"
      : order.status === "preparing"
        ? "ready"
        : undefined;
}

export async function changeProducerOrder(command: ProducerCommand) {
  if (!navigator.onLine)
    throw new ProducerOrderError("Reconnectez-vous pour mettre à jour une commande.");
  const action = producerActions[command.action];
  if (!action) throw new ProducerOrderError("Cette action n’est pas disponible.");
  if (command.note.length > 500 || (command.action === "decline" && command.note.trim().length < 5))
    throw new ProducerOrderError(
      command.action === "decline"
        ? "Indiquez un motif de refus de 5 à 500 caractères."
        : "Limitez la précision à 500 caractères.",
    );
  const database = demoStockDatabase();
  await database.transaction("rw", database.orders, database.lots, async () => {
    const order = await database.orders.get(command.orderId);
    if (!order || !isProducerOrder(order))
      throw new ProducerOrderError("Cette commande ne fait pas partie de votre espace producteur.");
    const activities = orderActivities(order);
    if (activities.some((event) => event.id === command.id)) return;
    if (orderVersion(order) !== command.expectedVersion || order.status !== action.from)
      throw new ProducerOrderError(
        "Cette commande a évolué. Fermez le récapitulatif et vérifiez son nouvel état avant de poursuivre.",
      );
    const lot = await database.lots.get(order.lotId);
    if (!lot || lot.producer !== demoProducer.name)
      throw new ProducerOrderError("Le lot de cette commande ne fait pas partie de votre espace.");
    if (
      lot.status !== "verified" ||
      Math.round(lot.reservedKg * 1000) < Math.round(order.quantityKg * 1000) ||
      Math.round(lot.verifiedKg * 1000) < Math.round(lot.reservedKg * 1000)
    )
      throw new ProducerOrderError(
        "Les quantités de ce lot nécessitent un contrôle. La commande n’a pas été modifiée.",
      );
    const now = new Date().toISOString();
    const next: DemoOrder = {
      ...order,
      status: action.to,
      version: orderVersion(order) + 1,
      activities: [
        ...activities,
        {
          id: command.id,
          status: action.to,
          at: now,
          actorId: demoProducer.id,
          actorName: demoProducer.name,
          role: "producer",
          note: command.note.trim(),
        },
      ],
    };
    if (command.action === "decline") {
      next.cancelledAt = now;
      next.cancelledBy = "producer";
      next.cancellationReason = command.note.trim();
      await database.lots.put({
        ...lot,
        reservedKg:
          (Math.round(lot.reservedKg * 1000) - Math.round(order.quantityKg * 1000)) / 1000,
        version: lot.version + 1,
      });
    }
    if (!navigator.onLine)
      throw new ProducerOrderError("Reconnectez-vous pour mettre à jour une commande.");
    await database.orders.put(next);
  });
  notifyStockChange();
}
