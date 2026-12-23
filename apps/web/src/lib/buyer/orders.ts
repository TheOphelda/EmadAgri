import { demoStockDatabase, grams, notifyStockChange, type AgentLot } from "@/lib/agent/stock";
import { availableKg } from "@/lib/demo/lots";
import { number } from "@/lib/utils";
import { orderActivities, orderVersion } from "@/lib/orders/workflow";
import {
  demoBuyerId,
  orderReference,
  type DemoOrder,
  type OrderCommand,
  type OrderSelection,
} from "./types";

export class BuyerRuleError extends Error {}
export type SelectionErrors = Partial<Record<"quantity" | "address" | "note", string>>;

export function validateSelection(lot: AgentLot, selection: OrderSelection): SelectionErrors {
  const errors: SelectionErrors = {};
  try {
    const quantityG = grams(selection.quantity);
    if (quantityG < Math.round(lot.minimumKg * 1000))
      errors.quantity = `Le minimum pour ce lot est de ${number(lot.minimumKg)} kg.`;
    else if (quantityG > Math.round(availableKg(lot) * 1000))
      errors.quantity = `Il reste ${number(availableKg(lot))} kg disponibles sur ce lot.`;
  } catch {
    errors.quantity = "Saisissez une quantité en kg, avec au plus 3 décimales.";
  }
  if (selection.mode === "delivery_request" && selection.address.trim().length < 5)
    errors.address = "Précisez la localité et le lieu de livraison souhaité.";
  if (selection.address.length > 300)
    errors.address = "Limitez le lieu de livraison à 300 caractères.";
  if (selection.note.length > 500) errors.note = "Limitez les précisions à 500 caractères.";
  return errors;
}

export function quoteOrder(lot: AgentLot, command: OrderCommand) {
  if (lot.status !== "verified" || availableKg(lot) < lot.minimumKg)
    throw new BuyerRuleError("Ce lot n’est plus disponible à la commande.");
  if (lot.version !== command.expectedVersion || lot.pricePerKg !== command.expectedPricePerKg)
    throw new BuyerRuleError(
      "Le stock ou le prix a changé. Revenez à la saisie pour actualiser le récapitulatif.",
    );
  if (!["pickup", "delivery_request"].includes(command.mode))
    throw new BuyerRuleError("Choisissez un mode de retrait ou de livraison.");
  const errors = validateSelection(lot, command);
  const error = Object.values(errors).find(Boolean);
  if (error) throw new BuyerRuleError(error);
  const quantityG = grams(command.quantity);
  const numerator = quantityG * lot.pricePerKg;
  if (!Number.isSafeInteger(numerator + 500) || lot.pricePerKg <= 0)
    throw new BuyerRuleError("Le montant ne peut pas être calculé. Choisissez une autre quantité.");
  return { quantityKg: quantityG / 1000, productsTotalXof: Math.floor((numerator + 500) / 1000) };
}

function requireOnline() {
  if (!navigator.onLine)
    throw new BuyerRuleError(
      "Une connexion est nécessaire pour réserver ou annuler une réservation.",
    );
}

export async function createDemoOrder(command: OrderCommand): Promise<DemoOrder> {
  requireOnline();
  const database = demoStockDatabase();
  const order = await database.transaction("rw", database.lots, database.orders, async () => {
    const existing = await database.orders.get(command.id);
    if (existing) {
      if (
        existing.buyerId !== demoBuyerId ||
        existing.lotId !== command.lotId ||
        existing.quantityKg !== grams(command.quantity) / 1000
      )
        throw new BuyerRuleError(
          "La référence de cette opération est déjà utilisée. Reprenez la commande.",
        );
      return existing;
    }
    const lot = await database.lots.get(command.lotId);
    if (!lot) throw new BuyerRuleError("Ce lot est introuvable.");
    const quote = quoteOrder(lot, command);
    const order: DemoOrder = {
      id: command.id,
      reference: orderReference(command.id),
      lotId: lot.id,
      buyerId: demoBuyerId,
      status: "reserved",
      version: 1,
      createdAt: new Date().toISOString(),
      product: {
        product: lot.product,
        variety: lot.variety,
        producer: lot.producer,
        town: lot.town,
        region: lot.region,
        image: lot.image,
      },
      ...quote,
      pricePerKg: lot.pricePerKg,
      mode: command.mode,
      address: command.mode === "delivery_request" ? command.address.trim() : "",
      note: command.note.trim(),
    };
    order.activities = [
      {
        id: `${order.id}-created`,
        status: "reserved",
        at: order.createdAt,
        actorId: demoBuyerId,
        actorName: "Acheteur de démonstration",
        role: "buyer",
        note: "",
      },
    ];
    requireOnline();
    await database.orders.add(order);
    await database.lots.put({
      ...lot,
      reservedKg: (Math.round(lot.reservedKg * 1000) + Math.round(quote.quantityKg * 1000)) / 1000,
      version: lot.version + 1,
    });
    return order;
  });
  notifyStockChange();
  return order;
}

export async function cancelDemoOrder(id: string) {
  requireOnline();
  const database = demoStockDatabase();
  await database.transaction("rw", database.lots, database.orders, async () => {
    const order = await database.orders.get(id);
    if (!order || order.buyerId !== demoBuyerId)
      throw new BuyerRuleError("Cette commande est introuvable.");
    if (order.status === "cancelled") return;
    if (order.status !== "reserved")
      throw new BuyerRuleError(
        "Le producteur a déjà accepté cette commande. L’annulation à ce stade doit être traitée avec EMAD AGRI.",
      );
    if (order.stockOutAt)
      throw new BuyerRuleError(
        "Les produits ont déjà quitté le stock. Aucune réservation ne peut être restituée automatiquement.",
      );
    const lot = await database.lots.get(order.lotId);
    if (!lot)
      throw new BuyerRuleError(
        "Le lot de cette commande est introuvable. La réservation n’a pas été modifiée.",
      );
    const remainingG = Math.round(lot.reservedKg * 1000) - Math.round(order.quantityKg * 1000);
    if (remainingG < 0)
      throw new BuyerRuleError(
        "Les réservations sont incohérentes. Aucune quantité n’a été restituée.",
      );
    const now = new Date().toISOString();
    await database.orders.put({
      ...order,
      status: "cancelled",
      cancelledAt: now,
      cancelledBy: "buyer",
      version: orderVersion(order) + 1,
      activities: [
        ...orderActivities(order),
        {
          id: crypto.randomUUID(),
          status: "cancelled",
          at: now,
          actorId: demoBuyerId,
          actorName: "Acheteur de démonstration",
          role: "buyer",
          note: "",
        },
      ],
    });
    await database.lots.put({ ...lot, reservedKg: remainingG / 1000, version: lot.version + 1 });
  });
  notifyStockChange();
}
