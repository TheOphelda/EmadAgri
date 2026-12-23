import { demoStockDatabase, notifyStockChange } from "@/lib/agent/stock";
import {
  demoBuyerId,
  type DemoOrder,
  type OrderPayment,
  type PaymentAllocation,
  type PaymentMethod,
} from "@/lib/buyer/types";
import { demoProducer, isProducerOrder } from "@/lib/producer/orders";
import { orderActivities, orderVersion } from "./workflow";

export const paymentMethods: Record<PaymentMethod, string> = {
  cash: "Espèces",
  wave: "Wave",
  orange_money: "Orange Money",
  transfer: "Virement bancaire",
  other: "Autre mode",
};
export const paymentAllocations: Record<PaymentAllocation, string> = {
  products: "Produits",
  transport: "Transport",
};
export const canTrackPayments = (order: DemoOrder) =>
  !["reserved", "cancelled"].includes(order.status);
export const todayInDakar = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Dakar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function paymentBalance(order: DemoOrder, allocation: PaymentAllocation) {
  const due =
    allocation === "products"
      ? order.productsTotalXof
      : order.deliveryPlan?.status === "accepted"
        ? order.deliveryPlan.costXof
        : 0;
  const entries = (order.payments ?? []).filter((entry) => entry.allocation === allocation);
  const confirmed = entries
    .filter((entry) => entry.status === "confirmed")
    .reduce((sum, entry) => sum + entry.amountXof, 0);
  const pending = entries
    .filter((entry) => entry.status === "pending")
    .reduce((sum, entry) => sum + entry.amountXof, 0);
  return {
    due,
    confirmed,
    pending,
    remaining: due - confirmed,
    declarable: due - confirmed - pending,
  };
}
export function paymentSummary(order: DemoOrder) {
  const products = paymentBalance(order, "products"),
    transport = paymentBalance(order, "transport");
  const pending = products.pending + transport.pending;
  const confirmed = products.confirmed + transport.confirmed;
  const remaining = products.remaining + transport.remaining;
  const complete =
    remaining === 0 && (order.mode === "pickup" || order.deliveryPlan?.status === "accepted");
  return {
    pending,
    confirmed,
    remaining,
    complete,
    label:
      pending > 0
        ? "Paiement à vérifier"
        : complete
          ? "Réglé en démo"
          : remaining === 0
            ? "Produits réglés"
            : confirmed > 0
              ? order.status === "delivered"
                ? "Partiellement réglé"
                : "Acompte confirmé"
              : "À régler",
  };
}
export const transportHasPayments = (order: DemoOrder) =>
  (order.payments ?? []).some(
    (entry) => entry.allocation === "transport" && entry.status !== "rejected",
  );
export class PaymentError extends Error {}
export type PaymentCommand = {
  id: string;
  orderId: string;
  expectedVersion: number;
  role: "buyer" | "producer";
  action: "declare" | "record" | "confirm" | "reject";
  paymentId?: string;
  amount?: string;
  allocation?: PaymentAllocation;
  method?: PaymentMethod;
  reference?: string;
  paidOn?: string;
  note: string;
  acknowledged?: boolean;
};
export async function updatePayment(command: PaymentCommand) {
  if (!navigator.onLine) throw new PaymentError("Reconnectez-vous pour enregistrer un règlement.");
  if (
    !["declare", "record", "confirm", "reject"].includes(command.action) ||
    command.role !== (command.action === "declare" ? "buyer" : "producer")
  )
    throw new PaymentError("Cette action n’est pas disponible dans cet espace.");
  if (command.note.length > 500) throw new PaymentError("Limitez la précision à 500 caractères.");
  const db = demoStockDatabase();
  await db.transaction("rw", db.orders, async () => {
    const order = await db.orders.get(command.orderId);
    if (
      !order ||
      (command.role === "buyer" ? order.buyerId !== demoBuyerId : !isProducerOrder(order))
    )
      throw new PaymentError("Cette commande n’est pas disponible dans cet espace.");
    const activities = orderActivities(order);
    if (activities.some((event) => event.id === command.id)) return;
    if (orderVersion(order) !== command.expectedVersion)
      throw new PaymentError(
        "Cette commande a évolué. Fermez le récapitulatif et vérifiez le solde actuel.",
      );
    if (!canTrackPayments(order))
      throw new PaymentError("Le suivi des règlements commence après acceptation de la commande.");
    const now = new Date().toISOString();
    const payments = [...(order.payments ?? [])];
    let kind: "payment_declared" | "payment_recorded" | "payment_confirmed" | "payment_rejected";
    let eventNote: string;
    if (command.action === "declare" || command.action === "record") {
      if (
        !command.allocation ||
        !Object.hasOwn(paymentAllocations, command.allocation) ||
        !command.method ||
        !Object.hasOwn(paymentMethods, command.method)
      )
        throw new PaymentError("Choisissez l’affectation et le mode de paiement.");
      if (
        command.allocation === "transport" &&
        (order.mode !== "delivery_request" || order.deliveryPlan?.status !== "accepted")
      )
        throw new PaymentError(
          "Les frais de transport doivent être acceptés avant tout règlement du transport.",
        );
      if (!/^[0-9]{1,12}$/.test(command.amount?.trim() ?? "") || Number(command.amount) <= 0)
        throw new PaymentError("Saisissez un montant positif en FCFA, sans décimales.");
      const amount = Number(command.amount);
      const balance = paymentBalance(order, command.allocation);
      if (amount > balance.declarable)
        throw new PaymentError(
          "Ce montant dépasse le solde disponible après les paiements en attente. Vérifiez les déclarations existantes.",
        );
      const reference = command.reference?.trim() ?? "";
      if (reference.length > 120 || (command.method !== "cash" && reference.length < 3))
        throw new PaymentError(
          "Indiquez une référence de transaction de 3 à 120 caractères pour ce mode de paiement.",
        );
      const paidOn = command.paidOn ?? "";
      const date = new Date(`${paidOn}T00:00:00Z`);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(paidOn) ||
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== paidOn ||
        paidOn > todayInDakar()
      )
        throw new PaymentError("Indiquez une date de versement valide, au plus tard aujourd’hui.");
      if (
        reference &&
        payments.some(
          (entry) =>
            entry.status !== "rejected" &&
            entry.method === command.method &&
            entry.reference.toLocaleLowerCase("fr") === reference.toLocaleLowerCase("fr"),
        )
      )
        throw new PaymentError(
          "Cette référence est déjà utilisée sur cette commande. Vérifiez le paiement existant.",
        );
      if (!command.acknowledged)
        throw new PaymentError(
          command.action === "declare"
            ? "Confirmez avoir effectué ce versement."
            : "Confirmez avoir constaté cet encaissement.",
        );
      const entry: OrderPayment = {
        id: command.id,
        amountXof: amount,
        allocation: command.allocation,
        recipientName:
          command.allocation === "products"
            ? order.product.producer
            : order.deliveryPlan!.carrierName,
        method: command.method,
        reference,
        paidOn,
        note: command.note.trim(),
        createdAt: now,
        declaredBy: command.role,
        status: command.action === "record" ? "confirmed" : "pending",
        ...(command.action === "record" ? { decidedAt: now } : {}),
      };
      payments.push(entry);
      kind = command.action === "record" ? "payment_recorded" : "payment_declared";
      eventNote = `${paymentAllocations[entry.allocation]} · ${amount} FCFA · ${paymentMethods[entry.method]}${entry.note ? ` · ${entry.note}` : ""}`;
    } else {
      const index = payments.findIndex((entry) => entry.id === command.paymentId);
      const entry = payments[index];
      if (!entry || entry.status !== "pending")
        throw new PaymentError("Ce paiement n’est plus en attente de vérification.");
      if (command.action === "reject" && command.note.trim().length < 5)
        throw new PaymentError("Précisez le motif du refus en au moins 5 caractères.");
      if (command.action === "confirm" && !command.acknowledged)
        throw new PaymentError("Confirmez avoir constaté cet encaissement.");
      const balance = paymentBalance(order, entry.allocation);
      if (
        command.action === "confirm" &&
        (entry.amountXof > balance.remaining ||
          (entry.allocation === "transport" && order.deliveryPlan?.status !== "accepted"))
      )
        throw new PaymentError("Le montant dû a changé. Ce règlement nécessite une vérification.");
      payments[index] = {
        ...entry,
        status: command.action === "confirm" ? "confirmed" : "rejected",
        decidedAt: now,
        decisionNote: command.note.trim(),
      };
      kind = command.action === "confirm" ? "payment_confirmed" : "payment_rejected";
      eventNote = `${paymentAllocations[entry.allocation]} · ${entry.amountXof} FCFA${command.note.trim() ? ` · ${command.note.trim()}` : ""}`;
    }
    if (!navigator.onLine)
      throw new PaymentError("Reconnectez-vous pour enregistrer un règlement.");
    await db.orders.put({
      ...order,
      version: orderVersion(order) + 1,
      payments,
      activities: [
        ...activities,
        {
          id: command.id,
          kind,
          status: order.status,
          at: now,
          actorId: command.role === "buyer" ? demoBuyerId : demoProducer.id,
          actorName: command.role === "buyer" ? "Acheteur de démonstration" : demoProducer.name,
          role: command.role,
          note: eventNote,
        },
      ],
    });
  });
  notifyStockChange();
}
