import { demoStockDatabase, notifyStockChange } from "@/lib/agent/stock";
import { demoBuyerId, type DemoOrder, type OrderActivity } from "@/lib/buyer/types";
import { demoProducer, isProducerOrder } from "@/lib/producer/orders";
import { orderActivities, orderVersion } from "./workflow";
import { transportHasPayments } from "./payments";

export type FulfillmentAction =
  "propose" | "approve" | "request_change" | "handover" | "dispatch" | "receive";
export type FulfillmentCommand = {
  id: string;
  orderId: string;
  expectedVersion: number;
  action: FulfillmentAction;
  role: "buyer" | "producer";
  note: string;
  acknowledged?: boolean;
  organizer?: "producer" | "partner";
  carrierName?: string;
  cost?: string;
  plannedAtLocal?: string;
  pickupPoint?: string;
  reference?: string;
};
export class FulfillmentError extends Error {}
export const hasFulfillment = (order: DemoOrder) =>
  ["ready", "awaiting_receipt", "in_delivery", "delivered"].includes(order.status);
export const actionTitles: Record<FulfillmentAction, string> = {
  propose: "Proposer une livraison",
  approve: "Accepter cette livraison",
  request_change: "Demander une modification",
  handover: "Enregistrer la remise au retrait",
  dispatch: "Enregistrer le départ en livraison",
  receive: "Confirmer la réception",
};
export function transportDate(value: string) {
  return new Intl.DateTimeFormat("fr-SN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Dakar",
  }).format(new Date(`${value}:00Z`));
}

export async function updateFulfillment(command: FulfillmentCommand) {
  if (!navigator.onLine)
    throw new FulfillmentError("Reconnectez-vous pour enregistrer cette étape.");
  if (command.note.length > 500)
    throw new FulfillmentError("Limitez la précision à 500 caractères.");
  const producerAction = ["propose", "handover", "dispatch"].includes(command.action);
  if (
    (producerAction ? "producer" : "buyer") !== command.role ||
    !Object.hasOwn(actionTitles, command.action)
  )
    throw new FulfillmentError("Cette action n’est pas disponible dans cet espace.");
  const database = demoStockDatabase();
  await database.transaction("rw", database.orders, database.lots, database.events, async () => {
    const order = await database.orders.get(command.orderId);
    if (!order || (producerAction ? !isProducerOrder(order) : order.buyerId !== demoBuyerId))
      throw new FulfillmentError("Cette commande n’est pas disponible dans cet espace.");
    const activities = orderActivities(order);
    if (activities.some((event) => event.id === command.id)) return;
    if (orderVersion(order) !== command.expectedVersion)
      throw new FulfillmentError(
        "Cette commande a évolué. Fermez le récapitulatif et vérifiez son nouvel état.",
      );
    const now = new Date().toISOString();
    const next: DemoOrder = { ...order, version: orderVersion(order) + 1 };
    let kind: OrderActivity["kind"];
    let note = command.note.trim();
    const requiresReady = ["propose", "approve", "request_change", "handover", "dispatch"].includes(
      command.action,
    );
    if (requiresReady && (order.status !== "ready" || order.stockOutAt))
      throw new FulfillmentError(
        "Cette étape exige une commande prête qui n’a pas encore quitté le stock.",
      );
    if (
      ["propose", "approve", "request_change", "dispatch"].includes(command.action) &&
      order.mode !== "delivery_request"
    )
      throw new FulfillmentError("Cette commande prévoit un retrait, pas une livraison.");
    if (command.action === "propose") {
      if (transportHasPayments(order))
        throw new FulfillmentError(
          "Des règlements de transport existent. Le tarif nécessite une régularisation avant modification.",
        );
      if (!["producer", "partner"].includes(command.organizer ?? ""))
        throw new FulfillmentError("Choisissez qui organise le transport.");
      const carrierName =
        command.organizer === "producer" ? demoProducer.name : (command.carrierName?.trim() ?? "");
      if (carrierName.length < 2 || carrierName.length > 120)
        throw new FulfillmentError("Indiquez un responsable du transport de 2 à 120 caractères.");
      if (!/^\d{1,9}$/.test(command.cost?.trim() ?? ""))
        throw new FulfillmentError(
          "Indiquez les frais de livraison en FCFA, sans décimales. Saisissez 0 si elle est offerte.",
        );
      const planned = command.plannedAtLocal ?? "";
      if (
        planned &&
        (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(planned) ||
          !Number.isFinite(Date.parse(`${planned}:00Z`)))
      )
        throw new FulfillmentError("Vérifiez la date et l’heure prévues.");
      const cost = Number(command.cost);
      next.deliveryPlan = {
        id: command.id,
        organizer: command.organizer!,
        carrierName,
        costXof: cost,
        plannedAtLocal: planned,
        status: "pending",
        proposedAt: now,
      };
      kind = "delivery_proposed";
      note = `${carrierName} · transport ${cost} FCFA${note ? ` · ${note}` : ""}`;
    } else if (command.action === "approve") {
      if (order.deliveryPlan?.status !== "pending")
        throw new FulfillmentError("Il n’y a pas de proposition de livraison à accepter.");
      next.deliveryPlan = { ...order.deliveryPlan, status: "accepted", acceptedAt: now };
      kind = "delivery_accepted";
      note = `Transport accepté : ${order.deliveryPlan.costXof} FCFA${note ? ` · ${note}` : ""}`;
    } else if (command.action === "request_change") {
      if (transportHasPayments(order))
        throw new FulfillmentError(
          "Des règlements de transport existent. La modification nécessite une régularisation avec EMAD AGRI.",
        );
      if (!order.deliveryPlan || !["pending", "accepted"].includes(order.deliveryPlan.status))
        throw new FulfillmentError("Aucune proposition ne peut être modifiée à cette étape.");
      if (note.length < 5)
        throw new FulfillmentError("Précisez la modification souhaitée en au moins 5 caractères.");
      next.deliveryPlan = {
        ...order.deliveryPlan,
        status: "changes_requested",
        acceptedAt: undefined,
        changeReason: note,
      };
      kind = "delivery_change_requested";
    } else if (command.action === "receive") {
      const expected = order.mode === "pickup" ? "awaiting_receipt" : "in_delivery";
      if (order.status !== expected || !order.stockOutAt || order.receivedAt)
        throw new FulfillmentError("La réception ne peut pas être confirmée à cette étape.");
      if (!command.acknowledged)
        throw new FulfillmentError("Confirmez avoir reçu la totalité de la quantité commandée.");
      next.status = "delivered";
      next.receivedAt = now;
    } else {
      if (command.action === "handover" && order.mode !== "pickup")
        throw new FulfillmentError("Utilisez le départ en livraison pour cette commande.");
      if (command.action === "dispatch" && order.deliveryPlan?.status !== "accepted")
        throw new FulfillmentError(
          "L’acheteur doit accepter l’organisation et les frais avant le départ.",
        );
      if (!command.acknowledged)
        throw new FulfillmentError(
          "Confirmez que toute la quantité a été remise ou confiée au transport.",
        );
      const point = command.pickupPoint?.trim() ?? "";
      if (command.action === "handover" && (point.length < 3 || point.length > 200))
        throw new FulfillmentError("Précisez le lieu de remise en 3 à 200 caractères.");
      if ((command.reference?.length ?? 0) > 120)
        throw new FulfillmentError("Limitez la référence de remise à 120 caractères.");
      const lot = await database.lots.get(order.lotId);
      if (!lot || lot.producer !== demoProducer.name || lot.status !== "verified")
        throw new FulfillmentError("Le lot nécessite un contrôle avant sa sortie.");
      const quantityG = Math.round(order.quantityKg * 1000);
      const physicalG = Math.round(lot.verifiedKg * 1000);
      const reservedG = Math.round(lot.reservedKg * 1000);
      if (
        ![quantityG, physicalG, reservedG].every(Number.isSafeInteger) ||
        quantityG <= 0 ||
        quantityG > reservedG ||
        reservedG > physicalG
      )
        throw new FulfillmentError(
          "Le stock et les réservations sont incohérents. Aucune sortie n’a été enregistrée.",
        );
      const physicalAfter = (physicalG - quantityG) / 1000;
      const reservedAfter = (reservedG - quantityG) / 1000;
      await database.lots.put({
        ...lot,
        verifiedKg: physicalAfter,
        reservedKg: reservedAfter,
        version: lot.version + 1,
      });
      await database.events.add({
        id: command.id,
        lotId: lot.id,
        product: lot.product,
        producer: lot.producer,
        kind: "order_out",
        beforeKg: lot.verifiedKg,
        afterKg: physicalAfter,
        reservedKg: lot.reservedKg,
        reservedAfterKg: reservedAfter,
        beforeStatus: lot.status,
        afterVersion: lot.version + 1,
        reason: `${command.action === "handover" ? "Retrait" : "Départ en livraison"} · ${order.reference}`,
        method: "",
        proof: command.reference?.trim() ?? "",
        authorId: demoProducer.id,
        authorName: demoProducer.name,
        authorRole: "producer",
        orderId: order.id,
        createdAt: now,
      });
      next.status = command.action === "handover" ? "awaiting_receipt" : "in_delivery";
      next.stockOutAt = now;
      next.stockOutEventId = command.id;
      next.pickupPoint = command.action === "handover" ? point : undefined;
      next.handoverReference = command.reference?.trim() ?? "";
    }
    next.activities = [
      ...activities,
      {
        id: command.id,
        status: next.status,
        at: now,
        actorId: producerAction ? demoProducer.id : demoBuyerId,
        actorName: producerAction ? demoProducer.name : "Acheteur de démonstration",
        role: command.role,
        note,
        kind,
      },
    ];
    if (!navigator.onLine)
      throw new FulfillmentError("Reconnectez-vous pour enregistrer cette étape.");
    await database.orders.put(next);
  });
  notifyStockChange();
}
