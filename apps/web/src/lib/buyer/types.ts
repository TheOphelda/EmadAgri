import type { Lot } from "@/lib/demo/lots";

export type CollectionMode = "pickup" | "delivery_request";
export type OrderSelection = {
  quantity: string;
  mode: CollectionMode;
  address: string;
  note: string;
};
export type OrderCommand = OrderSelection & {
  id: string;
  lotId: string;
  expectedVersion: number;
  expectedPricePerKg: number;
};
export type OrderStage = "reserved" | "confirmed" | "preparing" | "ready" | "cancelled";
export type OrderActivity = {
  id: string;
  status: OrderStage;
  at: string;
  actorId: string;
  actorName: string;
  role: "buyer" | "producer";
  note: string;
};
export type DemoOrder = {
  id: string;
  reference: string;
  lotId: string;
  buyerId: string;
  status: OrderStage;
  version?: number;
  activities?: OrderActivity[];
  createdAt: string;
  cancelledAt?: string;
  cancelledBy?: "buyer" | "producer";
  cancellationReason?: string;
  product: Pick<Lot, "product" | "variety" | "producer" | "town" | "region" | "image">;
  quantityKg: number;
  pricePerKg: number;
  productsTotalXof: number;
  mode: CollectionMode;
  address: string;
  note: string;
};
export const demoBuyerId = "BUYER-DEMO-01";
export const orderReference = (id: string) => `CMD-${id.slice(0, 8).toUpperCase()}`;
