import { expect, test, type Page } from "@playwright/test";
import type { DemoOrder, OrderActivity } from "../src/lib/buyer/types";
import { demoLots } from "../src/lib/demo/lots";

function event(
  id: string,
  status: OrderActivity["status"],
  role: OrderActivity["role"],
  kind?: OrderActivity["kind"],
): OrderActivity {
  return {
    id,
    status,
    role,
    kind,
    at: "2026-11-04T10:00:00Z",
    actorId: role === "buyer" ? "BUYER-DEMO-01" : "PRODUCER-DEMO-01",
    actorName: role === "buyer" ? "Acheteur de démonstration" : "Moussa Ndiaye",
    note: "",
  };
}
function sample(id: string, overrides: Partial<DemoOrder> = {}): DemoOrder {
  return {
    id,
    reference: `CMD-${id.toUpperCase()}`,
    lotId: "LOT-001",
    buyerId: "BUYER-DEMO-01",
    status: "reserved",
    version: 1,
    createdAt: "2026-11-04T10:00:00Z",
    quantityKg: 50,
    pricePerKg: 350,
    productsTotalXof: 17500,
    mode: "pickup",
    address: "",
    note: "",
    product: {
      product: "Oignons",
      variety: "Violet de Galmi",
      producer: "Moussa Ndiaye",
      town: "Mboro",
      region: "Thiès",
      image: "",
    },
    activities: [event(`${id}-created`, "reserved", "buyer")],
    ...overrides,
  };
}
async function seed(page: Page, orders: DemoOrder[]) {
  await page.goto("/notifications");
  await expect(page.locator(".notification-summary")).toBeVisible();
  await page.evaluate(
    async (orders) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("emad-agri-stock-demo-v1");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction(["orders", "notificationReads"], "readwrite");
          tx.objectStore("orders").clear();
          tx.objectStore("notificationReads").clear();
          for (const order of orders) tx.objectStore("orders").put(order);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    orders,
  );
  await page.reload();
  await expect(page.locator(".notification-summary")).toBeVisible();
}
async function business(page: Page) {
  return page.evaluate(
    async () =>
      new Promise<string>((resolve, reject) => {
        const request = indexedDB.open("emad-agri-stock-demo-v1");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction(["orders", "lots", "events"], "readonly");
          const orders = tx.objectStore("orders").getAll(),
            lots = tx.objectStore("lots").getAll(),
            events = tx.objectStore("events").getAll();
          tx.oncomplete = () => {
            db.close();
            resolve(
              JSON.stringify({ orders: orders.result, lots: lots.result, events: events.result }),
            );
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
}
async function reserve(page: Page) {
  await page.goto("/commandes/nouvelle?lot=LOT-001&quantite=500");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  return page.url().split("/").at(-1)!;
}
async function transition(page: Page, start: string, end: string, status: string) {
  await page.getByRole("button", { name: start, exact: true }).click();
  await page.getByRole("button", { name: end, exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(status);
}

test("centres vides, cloches sans fausse pastille et rendu mobile à 320 px", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of ["/notifications", "/acheteur/notifications"]) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: "Aucune notification pour le moment", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".notifications-counter")).toHaveCount(0);
    await expect(page.locator(".notification-dot")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Tout marquer comme lu", exact: true }),
    ).toBeDisabled();
    await page.screenshot({
      path: info.outputPath(
        `${route.startsWith("/acheteur") ? "acheteur" : "producteur"}-vide.png`,
      ),
      fullPage: true,
    });
    await page.setViewportSize({ width: 320, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.setViewportSize(info.project.use.viewport!);
  }
  expect(errors).toEqual([]);
});

test("réservation, préparation, remise et réception : destinataires et lectures distincts", async ({
  page,
  context,
}, info) => {
  const id = await reserve(page);
  const producer = await context.newPage();
  await producer.goto("/notifications");
  await expect(producer.locator(".notification-item.unread")).toHaveCount(1);
  const before = await business(producer);
  await producer.getByRole("button", { name: /^Ouvrir : Nouvelle réservation/ }).click();
  await expect(producer).toHaveURL(new RegExp(`/producteur/commandes/${id}$`));
  expect(await business(producer)).toBe(before);
  await expect(producer.locator(".notifications-counter")).toHaveCount(0);
  await page.goto("/acheteur/notifications");
  await expect(page.locator(".notification-item")).toHaveCount(0);
  await transition(producer, "Confirmer la commande", "Oui, confirmer la commande", "Confirmée");
  await transition(
    producer,
    "Démarrer la préparation",
    "Oui, démarrer la préparation",
    "En préparation",
  );
  await transition(producer, "Marquer comme prête", "Oui, la commande est prête", "Prête");
  await expect(page.locator(".notification-item.unread")).toHaveCount(3);
  await expect(page.locator(".notifications-counter")).toHaveText("3");
  await page.screenshot({ path: info.outputPath("acheteur-commandes.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize(info.project.use.viewport!);
  await page.getByRole("button", { name: /^Ouvrir : Commande prête/ }).click();
  await expect(page).toHaveURL(new RegExp(`/commandes/${id}$`));
  await expect(page.locator(".notifications-counter")).toHaveText("2");
  await page.goto("/acheteur/notifications");
  await page.getByRole("button", { name: "Tout marquer comme lu", exact: true }).click();
  await expect(page.locator(".notification-item.unread")).toHaveCount(0);
  await page.getByRole("button", { name: "Marquer non lue", exact: true }).first().click();
  await expect(page.locator(".notification-item.unread")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".notification-item.unread")).toHaveCount(1);
  await page.getByRole("button", { name: "Tout marquer comme lu", exact: true }).click();
  await expect(page.locator(".notification-item.unread")).toHaveCount(0);
  await producer.getByRole("button", { name: "Enregistrer le retrait", exact: true }).click();
  await producer
    .getByLabel("Lieu de remise", { exact: true })
    .fill("Magasin de démonstration à Mboro");
  await producer.locator(".fulfillment-panel").getByRole("checkbox").check();
  await producer.getByRole("button", { name: "Confirmer la remise", exact: true }).click();
  await expect(page.locator(".notification-item.unread")).toHaveCount(1);
  await page.getByRole("button", { name: /^Ouvrir : Remise enregistrée/ }).click();
  await page.getByRole("button", { name: "Confirmer la réception", exact: true }).click();
  await page.locator(".fulfillment-panel").getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer ma réception", exact: true }).click();
  await producer.goto("/notifications");
  await expect(producer.locator(".notification-item.unread")).toHaveCount(1);
  await expect(producer.locator(".notification-item.unread")).toContainText("Réception confirmée");
});

test("paiements déclarés, confirmés et refusés : liens vers les règlements", async ({
  page,
  context,
}, info) => {
  const id = await reserve(page);
  const producer = await context.newPage();
  await producer.goto(`/producteur/commandes/${id}`);
  await transition(producer, "Confirmer la commande", "Oui, confirmer la commande", "Confirmée");
  async function declare(amount: string) {
    await page.goto(`/commandes/${id}`);
    await page.getByRole("button", { name: "Déclarer un versement", exact: true }).click();
    await page.getByLabel("Montant du versement (FCFA)", { exact: true }).fill(amount);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Enregistrer ma déclaration", exact: true }).click();
    await expect(page.locator(".payment-panel form")).toHaveCount(0);
  }
  await declare("25000");
  await producer.goto("/notifications");
  await producer.getByRole("button", { name: "Paiements", exact: true }).click();
  await expect(producer.locator(".notification-item")).toHaveCount(1);
  await producer.getByRole("button", { name: /^Ouvrir : Versement à vérifier/ }).click();
  await expect(producer).toHaveURL(new RegExp(`/producteur/commandes/${id}#reglements$`));
  await producer.getByRole("button", { name: "Vérifier ce versement", exact: true }).click();
  await producer.getByRole("checkbox").check();
  await producer.getByRole("button", { name: "Confirmer l’encaissement", exact: true }).click();
  await declare("10000");
  await producer.getByRole("button", { name: "Refuser", exact: true }).click();
  await producer
    .getByLabel("Motif du refus", { exact: true })
    .fill("Versement non retrouvé dans la démonstration");
  await producer.getByRole("button", { name: "Confirmer le refus", exact: true }).click();
  await page.goto("/acheteur/notifications");
  await page.getByRole("button", { name: "Paiements", exact: true }).click();
  await expect(page.locator(".notification-item")).toHaveCount(2);
  await expect(page.locator(".notification-list")).toContainText("Versement confirmé");
  await expect(page.locator(".notification-list")).toContainText("Déclaration de paiement refusée");
  await page.screenshot({ path: info.outputPath("acheteur-paiements.png"), fullPage: true });
  await page.getByRole("button", { name: /^Ouvrir : Déclaration de paiement refusée/ }).click();
  await expect(page).toHaveURL(new RegExp(`/commandes/${id}#reglements$`));
  await expect(page.locator(".payment-decision")).toContainText("Versement non retrouvé");
});

test("projection historique : doublons, rôles, propriétaires et anciennes commandes", async ({
  page,
}) => {
  const events = [
    event("created", "reserved", "buyer"),
    event("confirmed", "confirmed", "producer"),
    event("preparing", "preparing", "producer"),
    event("ready", "ready", "producer"),
    event("proposal", "ready", "producer", "delivery_proposed"),
    event("accepted", "ready", "buyer", "delivery_accepted"),
    event("change", "ready", "buyer", "delivery_change_requested"),
    event("proposal2", "ready", "producer", "delivery_proposed"),
    event("accepted2", "ready", "buyer", "delivery_accepted"),
    event("depart", "in_delivery", "producer"),
    event("received", "delivered", "buyer"),
    event("declare", "confirmed", "buyer", "payment_declared"),
    event("confirmed-payment", "confirmed", "producer", "payment_confirmed"),
    event("recorded-payment", "confirmed", "producer", "payment_recorded"),
    event("declare2", "confirmed", "buyer", "payment_declared"),
    event("rejected", "confirmed", "producer", "payment_rejected"),
  ];
  await seed(page, [
    sample("historique", {
      status: "delivered",
      activities: [
        ...events,
        events[15],
        { ...event("bad-actor", "reserved", "buyer"), actorId: "AUTRE" },
      ],
    }),
    sample("ancien-refus", {
      status: "cancelled",
      activities: undefined,
      cancelledBy: "producer",
      cancelledAt: "2026-11-04T12:00:00Z",
    }),
    sample("autre-acheteur", {
      buyerId: "AUTRE",
      activities: [{ ...event("other-created", "reserved", "buyer"), actorId: "AUTRE" }],
    }),
    sample("autre-producteur", {
      product: { ...sample("x").product, producer: "Aminata Diop" },
      activities: [event("other-confirmed", "confirmed", "producer")],
    }),
    sample("hors-perimetre", {
      buyerId: "AUTRE",
      product: { ...sample("x").product, producer: "Aminata Diop" },
      activities: [event("none", "confirmed", "producer")],
    }),
  ]);
  await expect(page.locator(".notification-item")).toHaveCount(9);
  await expect(page.locator(".notification-list")).not.toContainText("CMD-AUTRE-PRODUCTEUR");
  await page.goto("/acheteur/notifications");
  await expect(page.locator(".notification-item")).toHaveCount(11);
  await expect(page.locator(".notification-list")).not.toContainText("CMD-AUTRE-ACHETEUR");
  await expect(page.locator(".notification-list")).toContainText("CMD-AUTRE-PRODUCTEUR");
  await expect(
    page.getByRole("button", { name: /^Ouvrir : Déclaration de paiement refusée/ }),
  ).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Ouvrir : Commande refusée/ })).toHaveCount(1);
});

test("pagination et lecture en masse : les nouveaux événements restent non lus", async ({
  page,
  context,
}) => {
  await seed(
    page,
    Array.from({ length: 22 }, (_, i) => sample(`commande-${i}`)),
  );
  await expect(page.locator(".notifications-counter")).toHaveText("22");
  await expect(page.locator(".notification-item")).toHaveCount(20);
  await page.getByRole("button", { name: "Afficher plus de notifications", exact: true }).click();
  await expect(page.locator(".notification-item")).toHaveCount(22);
  const before = await business(page);
  await page.getByRole("button", { name: "Tout marquer comme lu", exact: true }).click();
  await expect(page.locator(".notification-item.unread")).toHaveCount(0);
  expect(await business(page)).toBe(before);
  const buyer = await context.newPage();
  await reserve(buyer);
  await expect(page.locator(".notification-item.unread")).toHaveCount(1);
  await page.getByRole("button", { name: "Non lues", exact: true }).click();
  await expect(page.locator(".notification-item")).toHaveCount(1);
  await expect(page.locator(".notifications-counter")).toHaveText("1");
});

test("échec transactionnel, lecture hors connexion et réinitialisation", async ({
  page,
  context,
}) => {
  await seed(page, [sample("a"), sample("b")]);
  const before = await business(page);
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    let attempts = 0;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "notificationReads" && attempts++ === 1)
        throw new DOMException("Stockage indisponible", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await page.getByRole("button", { name: "Tout marquer comme lu", exact: true }).click();
  await expect(page.locator(".notification-read-error")).toBeVisible();
  await expect(page.locator(".notification-item.unread")).toHaveCount(2);
  expect(await business(page)).toBe(before);
  await page.reload();
  await expect(page.locator(".notification-item.unread")).toHaveCount(2);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Tout marquer comme lu", exact: true }).click();
  await expect(page.locator(".notification-item.unread")).toHaveCount(0);
  await expect(page.locator(".notification-offline")).toBeVisible();
  await context.setOffline(false);
  const agent = await context.newPage();
  await agent.goto("/agent/historique");
  await agent.getByRole("button", { name: "Réinitialiser la simulation", exact: true }).click();
  await agent.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await expect(page.locator(".notification-item")).toHaveCount(0);
  const reads = await page.evaluate(
    async () =>
      new Promise<number>((resolve, reject) => {
        const r = indexedDB.open("emad-agri-stock-demo-v1");
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction("notificationReads"),
            count = tx.objectStore("notificationReads").count();
          tx.oncomplete = () => {
            db.close();
            resolve(count.result);
          };
        };
      }),
  );
  expect(reads).toBe(0);
});

test("migration version 2 : commandes et stocks conservés, centres exclus du cache PWA", async ({
  page,
}) => {
  await page.goto("/connexion");
  await page.evaluate(
    async (data) =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open("emad-agri-stock-demo-v1", 20);
        r.onupgradeneeded = () => {
          const db = r.result;
          db.createObjectStore("lots", { keyPath: "id" });
          const events = db.createObjectStore("events", { keyPath: "id" });
          events.createIndex("lotId", "lotId");
          events.createIndex("createdAt", "createdAt");
          const orders = db.createObjectStore("orders", { keyPath: "id" });
          for (const key of ["lotId", "buyerId", "createdAt", "status"])
            orders.createIndex(key, key);
        };
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction(["lots", "orders"], "readwrite");
          for (const lot of data.lots) tx.objectStore("lots").put(lot);
          tx.objectStore("orders").put(data.order);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    {
      lots: demoLots.map((lot) => ({ ...lot, version: 4 })),
      order: sample("ancien", {
        status: "confirmed",
        version: 4,
        activities: [
          event("old-created", "reserved", "buyer"),
          event("old-confirmed", "confirmed", "producer"),
        ],
      }),
    },
  );
  await page.goto("/acheteur/notifications");
  await expect(page.locator(".notification-item")).toHaveCount(1);
  const state = await page.evaluate(
    async () =>
      new Promise<{ version: number; orderVersion: number; physical: number; reads: number }>(
        (resolve, reject) => {
          const r = indexedDB.open("emad-agri-stock-demo-v1");
          r.onerror = () => reject(r.error);
          r.onsuccess = () => {
            const db = r.result,
              version = db.version,
              tx = db.transaction(["orders", "lots", "notificationReads"]),
              o = tx.objectStore("orders").get("ancien"),
              l = tx.objectStore("lots").get("LOT-001"),
              count = tx.objectStore("notificationReads").count();
            tx.oncomplete = () => {
              db.close();
              resolve({
                version,
                orderVersion: o.result.version,
                physical: l.result.verifiedKg,
                reads: count.result,
              });
            };
          };
        },
      ),
  );
  expect(state).toEqual({ version: 40, orderVersion: 4, physical: 2000, reads: 0 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.locator(".notification-item")).toHaveCount(1);
  await page.goto("/notifications");
  await expect(page.locator(".notification-item")).toHaveCount(1);
  const cached = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map((request) => new URL(request.url).pathname),
        ),
      )
    ).flat(),
  );
  expect(cached).not.toContain("/notifications");
  expect(cached).not.toContain("/acheteur/notifications");
});
