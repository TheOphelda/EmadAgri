import Dexie, { type EntityTable } from "dexie";
import { demoLots, type Lot } from "@/lib/demo/lots";
import type { DemoOrder } from "@/lib/buyer/types";
import type { NotificationRead } from "@/lib/notifications/types";
import type { AccountRecord } from "@/lib/account/types";

export const demoAgent = {
  id: "AGENT-DEMO-01",
  name: "Awa Diop",
  sector: "Mboro et Notto",
  producers: ["Moussa Ndiaye", "Fatou Fall"],
};
export type AgentLot = Lot & { version: number };
export type OperationKind = "verification" | "correction" | "loss";
export type StockCommand = {
  id: string;
  lotId: string;
  expectedVersion: number;
  kind: OperationKind;
  quantity: string;
  reason: string;
  method: string;
  proof: string;
};
export type StockEvent = {
  id: string;
  lotId: string;
  product: string;
  producer: string;
  kind: OperationKind | "order_out";
  beforeKg: number;
  afterKg: number;
  reservedKg: number;
  beforeStatus: Lot["status"];
  afterVersion: number;
  reason: string;
  method: string;
  proof: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  orderId?: string;
  authorRole?: "agent" | "producer";
  reservedAfterKg?: number;
};
export const operationNames: Record<StockEvent["kind"], string> = {
  verification: "Vérification terrain",
  correction: "Correction d’inventaire",
  loss: "Perte de stock",
  order_out: "Sortie de commande",
};
export const methods = { weighing: "Pesée sur place", inventory: "Inventaire physique" };
export const initialAgentLots: AgentLot[] = demoLots.map((lot) => ({ ...lot, version: 1 }));
export const inAgentSector = (lot: Lot) => demoAgent.producers.includes(lot.producer);

type StockDatabase = Dexie & {
  lots: EntityTable<AgentLot, "id">;
  events: EntityTable<StockEvent, "id">;
  orders: EntityTable<DemoOrder, "id">;
  notificationReads: EntityTable<NotificationRead, "id">;
  accounts: EntityTable<AccountRecord, "id">;
};
let database: StockDatabase | undefined;
export function demoStockDatabase() {
  if (!database) {
    database = new Dexie("emad-agri-stock-demo-v1") as StockDatabase;
    database.version(1).stores({ lots: "id", events: "id, lotId, createdAt" });
    database.version(2).stores({ orders: "id, lotId, buyerId, createdAt, status" });
    database.version(3).stores({ notificationReads: "id, scope" });
    database.version(4).stores({ accounts: "id, role" });
  }
  return database;
}

export async function readDemoStock() {
  const database = demoStockDatabase();
  return database.transaction(
    "rw",
    database.lots,
    database.events,
    database.orders,
    database.notificationReads,
    database.accounts,
    async () => {
      if ((await database.lots.count()) === 0) await database.lots.bulkAdd(initialAgentLots);
      return {
        lots: await database.lots.toArray(),
        events: await database.events.orderBy("createdAt").reverse().toArray(),
        orders: await database.orders.orderBy("createdAt").reverse().toArray(),
        notificationReads: await database.notificationReads.toArray(),
        accounts: await database.accounts.toArray(),
      };
    },
  );
}

export function grams(value: string): number {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d{1,9}(?:\.\d{1,3})?$/.test(normalized))
    throw new Error("Saisissez une quantité en kg, avec au plus 3 décimales.");
  const [whole, decimal = ""] = normalized.split(".");
  return Number(whole) * 1000 + Number(decimal.padEnd(3, "0"));
}

export function previewStockOperation(lot: AgentLot, command: StockCommand) {
  if (!inAgentSector(lot))
    throw new Error("Ce lot ne fait pas partie du secteur de démonstration.");
  if (lot.version !== command.expectedVersion)
    throw new Error(
      "Ce lot a été modifié. Rechargez ses données et vérifiez à nouveau votre saisie.",
    );
  if (command.kind === "verification" ? lot.status !== "declared" : lot.status !== "verified")
    throw new Error("Cette opération ne correspond plus au statut du lot.");
  if (command.reason.trim().length < 5 || command.reason.length > 500)
    throw new Error("Indiquez un motif de 5 à 500 caractères.");
  if (command.kind !== "loss" && !Object.hasOwn(methods, command.method))
    throw new Error("Choisissez une méthode de contrôle.");
  if (command.proof.length > 160)
    throw new Error("Limitez la référence du contrôle à 160 caractères.");
  const quantity = grams(command.quantity);
  const before = Math.round(lot.verifiedKg * 1000);
  const after = command.kind === "loss" ? before - quantity : quantity;
  if (command.kind === "loss" && quantity <= 0)
    throw new Error("La quantité perdue doit être supérieure à zéro.");
  if (after < 0) throw new Error("La perte ne peut pas dépasser le stock physique.");
  if (after < Math.round(lot.reservedKg * 1000))
    throw new Error(
      "Le stock restant serait inférieur aux réservations. Faites traiter cet écart avant de poursuivre ; les réservations ne peuvent pas être effacées ici.",
    );
  if (command.kind === "correction" && after === before)
    throw new Error("Le stock saisi est identique. Aucune correction n’est nécessaire.");
  return {
    afterKg: after / 1000,
    deltaKg: (after - before) / 1000,
    availableKg: (after - Math.round(lot.reservedKg * 1000)) / 1000,
  };
}

export async function commitDemoStock(command: StockCommand) {
  const database = demoStockDatabase();
  await database.transaction("rw", database.lots, database.events, async () => {
    const duplicate = await database.events.get(command.id);
    if (duplicate) return;
    const lot = await database.lots.get(command.lotId);
    if (!lot) throw new Error("Ce lot est introuvable. Rechargez les données.");
    const preview = previewStockOperation(lot, command);
    const next = {
      ...lot,
      verifiedKg: preview.afterKg,
      status: "verified" as const,
      version: lot.version + 1,
    };
    await database.lots.put(next);
    await database.events.add({
      id: command.id,
      lotId: lot.id,
      product: lot.product,
      producer: lot.producer,
      kind: command.kind,
      beforeKg: lot.verifiedKg,
      afterKg: next.verifiedKg,
      reservedKg: lot.reservedKg,
      beforeStatus: lot.status,
      afterVersion: next.version,
      reason: command.reason.trim(),
      method: command.kind === "loss" ? "" : command.method,
      proof: command.proof.trim(),
      authorId: demoAgent.id,
      authorName: demoAgent.name,
      createdAt: new Date().toISOString(),
    });
  });
  notifyStockChange();
}

export async function resetDemoStock() {
  const database = demoStockDatabase();
  await database.transaction(
    "rw",
    database.lots,
    database.events,
    database.orders,
    database.notificationReads,
    async () => {
      await database.notificationReads.clear();
      await database.orders.clear();
      await database.events.clear();
      await database.lots.clear();
      await database.lots.bulkAdd(initialAgentLots);
    },
  );
  notifyStockChange();
}

export function notifyStockChange() {
  window.dispatchEvent(new Event("emad-stock-updated"));
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("emad-stock-demo");
    channel.postMessage("updated");
    channel.close();
  }
}
