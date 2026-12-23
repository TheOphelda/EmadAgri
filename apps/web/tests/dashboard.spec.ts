import { expect, test, type Page } from "@playwright/test";
import type { DemoOrder, OrderPayment } from "../src/lib/buyer/types";

const spaced = (value: number) =>
  new RegExp(`^${String(value).split("").join("[\\s\\u202f\\u00a0]*")}(?:\\s+(?:FCFA|kg))?$`);
const metric = (page: Page, name: string) =>
  page.locator(`[data-metric=${name}] .dashboard-metric-value`);
const stock = (page: Page, name: string) => page.locator(`[data-stock=${name}] dd`);
function sample(id: string, overrides: Partial<DemoOrder> = {}): DemoOrder {
  return {
    id,
    reference: `CMD-${id.toUpperCase()}`,
    lotId: "LOT-001",
    buyerId: "BUYER-DEMO-01",
    status: "delivered",
    version: 1,
    createdAt: "2026-09-01T10:00:00Z",
    receivedAt: "2026-11-04T00:00:00Z",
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
    ...overrides,
  };
}
function payment(
  id: string,
  amount: number,
  decidedAt?: string,
  overrides: Partial<OrderPayment> = {},
): OrderPayment {
  return {
    id,
    amountXof: amount,
    allocation: "products",
    recipientName: "Moussa Ndiaye",
    method: "cash",
    reference: "",
    paidOn: "2026-11-04",
    note: "",
    createdAt: "2026-11-04T00:00:00Z",
    declaredBy: "producer",
    status: "confirmed",
    decidedAt,
    ...overrides,
  };
}
async function seed(page: Page, orders: DemoOrder[]) {
  await page.goto("/");
  await expect(stock(page, "available")).toBeVisible();
  await page.evaluate(
    async (orders) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("emad-agri-stock-demo-v1");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction("orders", "readwrite"),
            store = tx.objectStore("orders");
          store.clear();
          for (const order of orders) store.put(order);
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
  await expect(stock(page, "available")).toBeVisible();
}

test("accueil opérationnel : zéros honnêtes, stocks du producteur et rendu à 320 px", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(metric(page, "sales")).toHaveText("0 FCFA");
  await expect(metric(page, "cash")).toHaveText("0 FCFA");
  await expect(stock(page, "available")).toHaveText(spaced(1500));
  await expect(stock(page, "physical")).toHaveText(spaced(2000));
  await expect(stock(page, "reserved")).toHaveText(/500 kg/);
  await expect(page.locator(".dashboard-stock-row")).toHaveCount(2);
  await expect(page.locator(".dashboard-stock-unverified")).toContainText("600 kg déclarés");
  await expect(page.locator(".dashboard-empty-orders")).toBeVisible();
  await expect(page.locator(".dashboard-action-list")).toContainText(
    "Pas de commande ou de versement à traiter",
  );
  await expect(page.locator(".dashboard-action-list a")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("tableau-de-bord-initial.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Déclarer un lot", exact: true }).click();
  await expect(page).toHaveURL(/\/lots\/nouveau$/);
  expect(errors).toEqual([]);
});

test("commande, acompte, remise et réception : indicateurs partagés à chaque étape", async ({
  page,
  context,
}, info) => {
  const dashboard = await context.newPage();
  await dashboard.goto("/");
  await expect(metric(dashboard, "sales")).toHaveText("0 FCFA");
  await page.goto("/commandes/nouvelle?lot=LOT-001&quantite=500");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  const id = page.url().split("/").at(-1)!;
  await expect(stock(dashboard, "available")).toHaveText(spaced(1000));
  await expect(metric(dashboard, "sales")).toHaveText("0 FCFA");
  await dashboard.getByRole("link", { name: "Commande à confirmer 1", exact: true }).click();
  await expect(dashboard).toHaveURL(new RegExp(`/producteur/commandes/${id}$`));
  await dashboard.goto("/");
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await page
    .locator(".payment-panel")
    .getByRole("button", { name: "Enregistrer un encaissement", exact: true })
    .click();
  await page.getByLabel("Montant du versement (FCFA)", { exact: true }).fill("25000");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer la saisie", exact: true }).click();
  await expect(metric(dashboard, "cash")).toHaveText(spaced(25000));
  await expect(metric(dashboard, "sales")).toHaveText("0 FCFA");
  await expect(dashboard.locator("[data-balance=products] dd")).toHaveText(spaced(150000));
  for (const [start, end, status] of [
    ["Démarrer la préparation", "Oui, démarrer la préparation", "En préparation"],
    ["Marquer comme prête", "Oui, la commande est prête", "Prête"],
  ]) {
    await page.getByRole("button", { name: start, exact: true }).click();
    await page.getByRole("button", { name: end, exact: true }).click();
    await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(status);
  }
  await page.getByRole("button", { name: "Enregistrer le retrait", exact: true }).click();
  await page.getByLabel("Lieu de remise", { exact: true }).fill("Magasin de démonstration à Mboro");
  await page.locator(".fulfillment-panel").getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer la remise", exact: true }).click();
  await expect(stock(dashboard, "physical")).toHaveText(spaced(1500));
  await expect(stock(dashboard, "reserved")).toHaveText(/500 kg/);
  await expect(stock(dashboard, "available")).toHaveText(spaced(1000));
  await expect(metric(dashboard, "sales")).toHaveText("0 FCFA");
  await page.goto(`/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la réception", exact: true }).click();
  await page.locator(".fulfillment-panel").getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer ma réception", exact: true }).click();
  await expect(metric(dashboard, "sales")).toHaveText(spaced(175000));
  await expect(metric(dashboard, "volume")).toHaveText("500 kg");
  await expect(metric(dashboard, "cash")).toHaveText(spaced(25000));
  await expect(dashboard.locator(".dashboard-product-sales tbody")).toContainText("Oignons");
  await dashboard.screenshot({
    path: info.outputPath("tableau-de-bord-activite.png"),
    fullPage: true,
  });
  await dashboard.setViewportSize({ width: 320, height: 740 });
  expect(await dashboard.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  );
  await page.goto("/agent/historique");
  await page.getByRole("button", { name: "Réinitialiser la simulation", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await expect(metric(dashboard, "sales")).toHaveText("0 FCFA");
  await expect(metric(dashboard, "cash")).toHaveText("0 FCFA");
  await expect(stock(dashboard, "available")).toHaveText(spaced(1500));
});

test("périodes Dakar : réception et constat, hors transport, annulations et autres producteurs", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-04T00:30:00Z"));
  const now = "2026-11-04T00:00:00Z";
  const acceptedPlan: DemoOrder["deliveryPlan"] = {
    id: "plan-demo",
    organizer: "partner",
    carrierName: "Partenaire de démonstration",
    costXof: 2500,
    plannedAtLocal: "",
    status: "accepted",
    proposedAt: now,
    acceptedAt: now,
  };
  await seed(page, [
    sample("borne7", {
      receivedAt: "2026-10-29T00:00:00Z",
      mode: "delivery_request",
      deliveryPlan: acceptedPlan,
      payments: [
        payment("a", 5000, now),
        payment("transport", 500, now, { allocation: "transport" }),
        payment("attente-transport", 500, undefined, {
          allocation: "transport",
          status: "pending",
        }),
      ],
    }),
    sample("ancienne", {
      receivedAt: "2026-09-25T10:00:00Z",
      payments: [payment("b", 2000, "2026-09-25T10:00:00Z")],
    }),
    sample("huitjours", {
      receivedAt: "2026-10-27T23:59:00Z",
      payments: [payment("c", 3000, "2026-10-27T23:59:00Z")],
    }),
    sample("acompte", {
      status: "confirmed",
      receivedAt: undefined,
      mode: "delivery_request",
      payments: [
        payment("d", 1000, now),
        payment("attente-produits", 700, undefined, { status: "pending" }),
      ],
    }),
    sample("annulee", { status: "cancelled", payments: [payment("ignore", 900000, now)] }),
    sample("autre", {
      product: { ...sample("x").product, producer: "Aminata Diop" },
      productsTotalXof: 900000,
      payments: [payment("autre", 900000, now)],
    }),
  ]);
  await expect(metric(page, "sales")).toHaveText(spaced(52500));
  await expect(metric(page, "cash")).toHaveText(spaced(11000));
  await expect(page.locator("[data-balance=products] dd")).toHaveText(spaced(59000));
  await expect(page.locator("[data-balance=transport] dd")).toHaveText(spaced(2000));
  await expect(page.locator("[data-balance=pending] dd")).toHaveText(spaced(1200));
  await page.getByRole("button", { name: "7 jours", exact: true }).click();
  await expect(metric(page, "sales")).toHaveText(spaced(17500));
  await expect(metric(page, "cash")).toHaveText(spaced(6000));
  await expect(page.locator(".dashboard-transport-cash")).toContainText("500 FCFA");
  await page.getByRole("button", { name: "30 jours", exact: true }).click();
  await expect(metric(page, "sales")).toHaveText(spaced(35000));
  await expect(metric(page, "cash")).toHaveText(spaced(9000));
  await expect(page.locator("[data-balance=products] dd")).toHaveText(spaced(59000));
  await expect(stock(page, "available")).toHaveText(spaced(1500));
  await page.getByRole("button", { name: "Toute l’activité", exact: true }).click();
  await expect(metric(page, "sales")).toHaveText(spaced(52500));
});

test("anciennes écritures sans date : pas de réception ni d’encaissement antidatés", async ({
  page,
}) => {
  await seed(page, [
    sample("sans-date", { receivedAt: undefined, payments: [payment("sans-date", 5000)] }),
  ]);
  await expect(metric(page, "sales")).toHaveText(spaced(17500));
  await expect(metric(page, "cash")).toHaveText(spaced(5000));
  await expect(page.getByText(/2 événements sans date/)).toBeVisible();
  await page.getByRole("button", { name: "7 jours", exact: true }).click();
  await expect(metric(page, "sales")).toHaveText("0 FCFA");
  await expect(metric(page, "cash")).toHaveText("0 FCFA");
  await expect(page.locator("[data-balance=products] dd")).toHaveText(spaced(12500));
});

test("échec de lecture : indicateurs masqués et nouvelle tentative possible", async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.count;
    let fail = true;
    IDBObjectStore.prototype.count = function (...args) {
      if (this.name === "lots" && fail) {
        fail = false;
        throw new DOMException("Lecture indisponible", "UnknownError");
      }
      return original.apply(this, args);
    };
  });
  await page.goto("/");
  await expect(page.locator(".error-message[role=alert]")).toContainText(
    "stockage de la simulation est indisponible",
  );
  await expect(page.locator("[data-metric]")).toHaveCount(0);
  await page.getByRole("button", { name: "Réessayer", exact: true }).click();
  await expect(stock(page, "available")).toHaveText(spaced(1500));
  await expect(metric(page, "sales")).toHaveText("0 FCFA");
});

test("lecture hors connexion et accueil financier exclu du cache de navigation", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(stock(page, "available")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(stock(page, "available")).toBeVisible();
  const cached = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map((request) => new URL(request.url).pathname),
        ),
      )
    ).flat(),
  );
  expect(cached).not.toContain("/");
  await context.setOffline(true);
  await expect(page.locator(".dashboard-offline")).toBeVisible();
  await page.getByRole("button", { name: "30 jours", exact: true }).click();
  await expect(metric(page, "sales")).toHaveText("0 FCFA");
  await expect(stock(page, "available")).toHaveText(spaced(1500));
  await context.setOffline(false);
  await expect(page.locator(".dashboard-offline")).toHaveCount(0);
});
