import { demoBuyerId, type DemoOrder, type OrderActivity } from "@/lib/buyer/types";
import { demoProducer, isProducerOrder } from "@/lib/producer/orders";
import type { NotificationRead, NotificationRole, OrderNotification } from "./types";

export const notificationScope = (role: NotificationRole) =>
  `${role}:${role === "buyer" ? demoBuyerId : demoProducer.id}`;
function eventMessage(
  event: OrderActivity,
): { title: string; category: OrderNotification["category"]; description: string } | undefined {
  const financial = {
    payment_declared: [
      "buyer",
      "Versement à vérifier",
      "Un versement a été déclaré. Vérifiez le règlement avant de confirmer son encaissement.",
    ],
    payment_recorded: [
      "producer",
      "Encaissement enregistré",
      "Le producteur a saisi un encaissement dans la démonstration.",
    ],
    payment_confirmed: [
      "producer",
      "Versement confirmé",
      "Votre versement a été confirmé dans la démonstration. Consultez le solde actualisé.",
    ],
    payment_rejected: [
      "producer",
      "Déclaration de paiement refusée",
      "Le producteur n’a pas confirmé ce versement. Consultez le motif dans le suivi des paiements.",
    ],
  } as const;
  if (event.kind && Object.hasOwn(financial, event.kind)) {
    const [actor, title, description] = financial[event.kind as keyof typeof financial];
    return event.role === actor ? { title, description, category: "payments" } : undefined;
  }
  const delivery = {
    delivery_proposed: [
      "producer",
      "Livraison proposée",
      "L’organisation et les frais de livraison attendent votre accord.",
    ],
    delivery_accepted: [
      "buyer",
      "Livraison acceptée",
      "L’acheteur a accepté la proposition de livraison et ses frais.",
    ],
    delivery_change_requested: [
      "buyer",
      "Livraison à revoir",
      "L’acheteur demande une modification de la proposition de livraison.",
    ],
  } as const;
  if (event.kind) {
    if (!Object.hasOwn(delivery, event.kind)) return;
    const [actor, title, description] = delivery[event.kind as keyof typeof delivery];
    return event.role === actor ? { title, description, category: "orders" } : undefined;
  }
  const states = {
    reserved: [
      "buyer",
      "Nouvelle réservation",
      "Une réservation a été créée pour votre lot. La commande attend votre confirmation.",
    ],
    confirmed: [
      "producer",
      "Commande confirmée",
      "Le producteur a accepté votre commande. Les quantités restent réservées.",
    ],
    preparing: [
      "producer",
      "Préparation en cours",
      "Le producteur a démarré la préparation de votre commande.",
    ],
    ready: [
      "producer",
      "Commande prête",
      "Les produits sont préparés. Consultez les modalités de retrait ou de livraison.",
    ],
    awaiting_receipt: [
      "producer",
      "Remise enregistrée",
      "Le producteur a enregistré la remise au retrait. Confirmez uniquement après réception complète.",
    ],
    in_delivery: [
      "producer",
      "Départ en livraison enregistré",
      "La commande a quitté le producteur. Vous pourrez confirmer sa réception après avoir reçu tous les produits.",
    ],
    delivered: [
      "buyer",
      "Réception confirmée",
      "L’acheteur a confirmé la réception complète. Les règlements restent suivis séparément.",
    ],
  } as const;
  if (event.status === "cancelled")
    return {
      title: event.role === "buyer" ? "Réservation annulée" : "Commande refusée",
      description:
        event.role === "buyer"
          ? "L’acheteur a annulé sa réservation. Sa quantité a été libérée."
          : "Le producteur a refusé la commande. Consultez le motif dans son suivi.",
      category: "orders",
    };
  const [actor, title, description] = states[event.status];
  return event.role === actor ? { title, description, category: "orders" } : undefined;
}
function notificationActivities(order: DemoOrder): OrderActivity[] {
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
  if (order.cancelledAt && order.cancelledBy)
    events.push({
      id: `${order.id}-cancelled`,
      status: "cancelled",
      at: order.cancelledAt,
      actorId: order.cancelledBy === "buyer" ? order.buyerId : demoProducer.id,
      actorName: "",
      role: order.cancelledBy,
      note: order.cancellationReason ?? "",
    });
  return events;
}
export function orderNotifications(
  orders: DemoOrder[],
  reads: NotificationRead[],
  role: NotificationRole,
): OrderNotification[] {
  const scope = notificationScope(role);
  const readIds = new Set(reads.filter((read) => read.scope === scope).map((read) => read.id));
  const unique = new Map<string, OrderNotification>();
  for (const order of orders) {
    if (role === "buyer" ? order.buyerId !== demoBuyerId : !isProducerOrder(order)) continue;
    for (const event of notificationActivities(order)) {
      if (event.role === role || (event.role === "buyer" && event.actorId !== order.buyerId))
        continue;
      const message = eventMessage(event);
      if (!message) continue;
      const id = `${scope}:${order.id}:${event.id}`;
      if (unique.has(id)) continue;
      unique.set(id, {
        id,
        orderId: order.id,
        reference: order.reference,
        at: event.at,
        ...message,
        description: `${message.description} ${order.product.product} · ${order.quantityKg.toLocaleString("fr-SN")} kg.`,
        href: `${role === "buyer" ? "/commandes" : "/producteur/commandes"}/${order.id}${message.category === "payments" ? "#reglements" : ""}`,
        read: readIds.has(id),
      });
    }
  }
  return [...unique.values()].sort(
    (a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0) || a.id.localeCompare(b.id),
  );
}
