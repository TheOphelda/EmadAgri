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
export type OrderStage =
  | "reserved"
  | "confirmed"
  | "preparing"
  | "ready"
  | "awaiting_receipt"
  | "in_delivery"
  | "delivered"
  | "cancelled";
export type DeliveryPlan = {
  id: string;
  organizer: "producer" | "partner";
  carrierName: string;
  costXof: number;
  plannedAtLocal: string;
  status: "pending" | "accepted" | "changes_requested";
  proposedAt: string;
  acceptedAt?: string;
  changeReason?: string;
};
export type OrderActivity = {
  id: string;
  status: OrderStage;
  at: string;
  actorId: string;
  actorName: string;
  role: "buyer" | "producer";
  note: string;
  kind?:
    | "delivery_proposed"
    | "delivery_accepted"
    | "delivery_change_requested"
    | "payment_declared"
    | "payment_confirmed"
    | "payment_rejected"
    | "payment_recorded";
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
  deliveryPlan?: DeliveryPlan;
  pickupPoint?: string;
  handoverReference?: string;
  stockOutAt?: string;
  stockOutEventId?: string;
  receivedAt?: string;
  payments?: OrderPayment[];
};
export type PaymentAllocation = "products" | "transport";
export type PaymentMethod = "cash" | "wave" | "orange_money" | "transfer" | "other";
export type OrderPayment = {
  id: string;
  amountXof: number;
  allocation: PaymentAllocation;
  recipientName: string;
  method: PaymentMethod;
  reference: string;
  paidOn: string;
  note: string;
  createdAt: string;
  declaredBy: "buyer" | "producer";
  status: "pending" | "confirmed" | "rejected";
  decidedAt?: string;
  decisionNote?: string;
};
export const demoBuyerId = "BUYER-DEMO-01";
export const orderReference = (id: string) => `CMD-${id.slice(0, 8).toUpperCase()}`;
