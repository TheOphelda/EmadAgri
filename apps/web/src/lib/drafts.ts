import Dexie, { type EntityTable } from "dexie";
import type { Product } from "./demo/lots";

export type LotDraft = {
  id: string;
  product: Product;
  quantity: string;
  unit: "kg" | "t";
  price: string;
  town: string;
  region: string;
  notes: string;
  updatedAt: string;
};

type DraftDatabase = Dexie & { lotDrafts: EntityTable<LotDraft, "id"> };
let database: DraftDatabase | undefined;
function db() {
  if (!database) {
    database = new Dexie("emad-agri-demo-v1") as DraftDatabase;
    database.version(1).stores({ lotDrafts: "id, updatedAt" });
  }
  return database;
}
export async function saveDraft(draft: LotDraft) {
  await db().lotDrafts.put(draft);
}
export async function listDrafts() {
  return db().lotDrafts.orderBy("updatedAt").reverse().toArray();
}
export async function getDraft(id: string) {
  return db().lotDrafts.get(id);
}
export async function deleteDraft(id: string) {
  await db().lotDrafts.delete(id);
}
