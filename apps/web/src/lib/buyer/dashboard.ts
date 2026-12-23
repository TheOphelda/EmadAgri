import { demoBuyerId, type DemoOrder } from "./types";
import { canTrackPayments, paymentBalance } from "@/lib/orders/payments";

export function buyerDashboard(orders: DemoOrder[]) {
  const own = orders.filter((order) => order.buyerId === demoBuyerId);
  const active = own.filter((order) => !["cancelled", "delivered"].includes(order.status));
  const reserved = own.filter(
    (order) =>
      ["reserved", "confirmed", "preparing", "ready"].includes(order.status) && !order.stockOutAt,
  );
  const payable = own.filter(canTrackPayments);
  const balances = payable.map((order) => ({
    order,
    products: paymentBalance(order, "products"),
    transport: paymentBalance(order, "transport"),
  }));
  return {
    own,
    active,
    reserved,
    reservedKg:
      reserved.reduce((sum, order) => sum + Math.round(order.quantityKg * 1000), 0) / 1000,
    reservedProductsXof: reserved.reduce((sum, order) => sum + order.productsTotalXof, 0),
    productsDue: balances.reduce((sum, entry) => sum + entry.products.remaining, 0),
    transportDue: balances.reduce((sum, entry) => sum + entry.transport.remaining, 0),
    confirmedXof: balances.reduce(
      (sum, entry) => sum + entry.products.confirmed + entry.transport.confirmed,
      0,
    ),
    pendingXof: balances.reduce(
      (sum, entry) => sum + entry.products.pending + entry.transport.pending,
      0,
    ),
    pendingCount: payable.reduce(
      (sum, order) =>
        sum + (order.payments ?? []).filter((payment) => payment.status === "pending").length,
      0,
    ),
    receivedCount: own.filter((order) => order.status === "delivered").length,
    unknownTransportCount: payable.filter(
      (order) => order.mode === "delivery_request" && order.deliveryPlan?.status !== "accepted",
    ).length,
    receipts: active.filter((order) => ["awaiting_receipt", "in_delivery"].includes(order.status)),
    proposals: active.filter(
      (order) =>
        order.status === "ready" &&
        order.mode === "delivery_request" &&
        order.deliveryPlan?.status === "pending",
    ),
    pickups: active.filter((order) => order.status === "ready" && order.mode === "pickup"),
    paymentsToFollow: balances
      .filter((entry) => entry.products.declarable + entry.transport.declarable > 0)
      .map((entry) => entry.order),
  };
}
