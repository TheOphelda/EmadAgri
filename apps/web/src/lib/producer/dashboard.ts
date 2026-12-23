import type { Lot } from "@/lib/demo/lots";
import { availableKg } from "@/lib/demo/lots";
import type { DemoOrder } from "@/lib/buyer/types";
import { canTrackPayments, paymentBalance } from "@/lib/orders/payments";
import { demoProducer, isProducerOrder } from "./orders";

export type DashboardPeriod = "all" | "7" | "30";
export function producerDashboard(
  lots: Lot[],
  orders: DemoOrder[],
  period: DashboardPeriod,
  now: Date,
) {
  const ownLots = lots.filter((lot) => lot.producer === demoProducer.name);
  const ownOrders = orders.filter(isProducerOrder);
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = period === "all" ? -Infinity : midnight - (Number(period) - 1) * 86400000;
  const inPeriod = (date?: string) => {
    if (!date) return period === "all";
    const time = Date.parse(date);
    return Number.isFinite(time) ? time >= start && time <= now.getTime() : period === "all";
  };
  const completed = ownOrders.filter(
    (order) => order.status === "delivered" && inPeriod(order.receivedAt),
  );
  const confirmedPayments = ownOrders
    .filter(canTrackPayments)
    .flatMap((order) =>
      (order.payments ?? []).filter(
        (payment) => payment.status === "confirmed" && inPeriod(payment.decidedAt),
      ),
    );
  const productsCash = confirmedPayments
    .filter((payment) => payment.allocation === "products")
    .reduce((sum, payment) => sum + payment.amountXof, 0);
  const transportCash = confirmedPayments
    .filter((payment) => payment.allocation === "transport")
    .reduce((sum, payment) => sum + payment.amountXof, 0);
  const balances = ownOrders.filter(canTrackPayments).map((order) => ({
    products: paymentBalance(order, "products"),
    transport: paymentBalance(order, "transport"),
  }));
  const sumKg = (values: number[]) =>
    values.reduce((sum, value) => sum + Math.round(value * 1000), 0) / 1000;
  const verifiedLots = ownLots.filter((lot) => lot.status === "verified");
  const salesByProduct = Array.from(new Set(completed.map((order) => order.product.product)))
    .map((product) => {
      const items = completed.filter((order) => order.product.product === product);
      return {
        product,
        quantityKg: sumKg(items.map((order) => order.quantityKg)),
        amountXof: items.reduce((sum, order) => sum + order.productsTotalXof, 0),
      };
    })
    .sort((a, b) => b.amountXof - a.amountXof);
  return {
    ownLots,
    ownOrders,
    verifiedLots,
    completed,
    salesByProduct,
    productsCash,
    transportCash,
    salesGross: completed.reduce((sum, order) => sum + order.productsTotalXof, 0),
    soldKg: sumKg(completed.map((order) => order.quantityKg)),
    physicalKg: sumKg(verifiedLots.map((lot) => lot.verifiedKg)),
    reservedKg: sumKg(verifiedLots.map((lot) => lot.reservedKg)),
    availableKg: sumKg(verifiedLots.map(availableKg)),
    declaredLots: ownLots.filter((lot) => lot.status === "declared"),
    productsDue: balances.reduce((sum, balance) => sum + balance.products.remaining, 0),
    transportDue: balances.reduce((sum, balance) => sum + balance.transport.remaining, 0),
    paymentsPending: balances.reduce(
      (sum, balance) => sum + balance.products.pending + balance.transport.pending,
      0,
    ),
    pendingPaymentCount: ownOrders
      .filter(canTrackPayments)
      .reduce(
        (sum, order) =>
          sum + (order.payments ?? []).filter((payment) => payment.status === "pending").length,
        0,
      ),
    unknownTransport: ownOrders.filter(
      (order) =>
        canTrackPayments(order) &&
        order.mode === "delivery_request" &&
        order.deliveryPlan?.status !== "accepted",
    ).length,
    undatedRecords:
      ownOrders.filter(
        (order) =>
          order.status === "delivered" &&
          (!order.receivedAt || !Number.isFinite(Date.parse(order.receivedAt))),
      ).length +
      ownOrders
        .filter(canTrackPayments)
        .flatMap((order) =>
          (order.payments ?? []).filter(
            (payment) =>
              payment.status === "confirmed" &&
              (!payment.decidedAt || !Number.isFinite(Date.parse(payment.decidedAt))),
          ),
        ).length,
    toConfirm: ownOrders.filter((order) => order.status === "reserved"),
    toPrepare: ownOrders.filter((order) => ["confirmed", "preparing"].includes(order.status)),
    ready: ownOrders.filter((order) => order.status === "ready"),
    receiptPending: ownOrders.filter((order) =>
      ["awaiting_receipt", "in_delivery"].includes(order.status),
    ),
    recentOrders: [...ownOrders]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 3),
  };
}
