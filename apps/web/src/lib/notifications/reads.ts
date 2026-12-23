import { demoStockDatabase, notifyStockChange } from "@/lib/agent/stock";
import { notificationScope, orderNotifications } from "./feed";
import type { NotificationRole } from "./types";

export async function setNotificationRead(role: NotificationRole, ids: string[], read: boolean) {
  if (!["buyer", "producer"].includes(role))
    throw new Error("Espace de notification indisponible.");
  const db = demoStockDatabase();
  await db.transaction("rw", db.orders, db.notificationReads, async () => {
    const available = new Set(
      orderNotifications(await db.orders.toArray(), [], role).map((item) => item.id),
    );
    const unique = [...new Set(ids)];
    if (unique.some((id) => !available.has(id)))
      throw new Error("Les notifications ont changé. Rechargez la liste avant de réessayer.");
    if (!read) await db.notificationReads.bulkDelete(unique);
    else {
      const existing = new Set(
        (await db.notificationReads.bulkGet(unique)).filter(Boolean).map((item) => item!.id),
      );
      await db.notificationReads.bulkPut(
        unique
          .filter((id) => !existing.has(id))
          .map((id) => ({ id, scope: notificationScope(role), readAt: new Date().toISOString() })),
      );
    }
  });
  notifyStockChange();
}
