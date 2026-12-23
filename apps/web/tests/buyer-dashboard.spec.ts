import { expect, test, type Page } from "@playwright/test";
import type { DemoOrder, OrderPayment } from "../src/lib/buyer/types";

const metric = (page: Page, name: string) =>
  page.locator(`[data-buyer-metric=${name}] .dashboard-metric-value`);
const finance = (page: Page, name: string) => page.locator(`[data-buyer-payment=${name}] dd`);
const amount = (value: number) =>
  new RegExp(`^${String(value).split("").join("[\\s\\u202f\\u00a0]*")} FCFA$`);
function order(id: string, overrides: Partial<DemoOrder> = {}): DemoOrder {
  const qty = overrides.quantityKg ?? 50;
  return {
    id,
    reference: `CMD-${id.toUpperCase()}`,
    lotId: "LOT-001",
    buyerId: "BUYER-DEMO-01",
    version: 1,
    status: "reserved",
    createdAt: "2026-11-04T10:00:00Z",
    quantityKg: qty,
    pricePerKg: 350,
    productsTotalXof: Math.round(qty * 350),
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
  amountXof: number,
  overrides: Partial<OrderPayment> = {},
): OrderPayment {
  return {
    id,
    amountXof,
    allocation: "products",
    recipientName: "Moussa Ndiaye",
    method: "cash",
    reference: "",
    paidOn: "2026-11-04",
    note: "",
    createdAt: "2026-11-04T10:00:00Z",
    declaredBy: "buyer",
    status: "confirmed",
    decidedAt: "2026-11-04T11:00:00Z",
    ...overrides,
  };
}
const plan: NonNullable<DemoOrder["deliveryPlan"]> = {
  id: "plan",
  organizer: "producer",
  carrierName: "Moussa Ndiaye",
  costXof: 2500,
  plannedAtLocal: "",
  status: "accepted",
  proposedAt: "2026-11-04T10:00:00Z",
  acceptedAt: "2026-11-04T11:00:00Z",
};
async function seed(page: Page, orders: DemoOrder[]) {
  await page.goto("/acheteur");
  await expect(metric(page, "active")).toBeVisible();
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
          for (const item of orders) store.put(item);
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
  await expect(metric(page, "active")).toBeVisible();
}
async function reserve(page: Page, qty = "500") {
  await page.goto(`/commandes/nouvelle?lot=LOT-001&quantite=${qty}`);
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  return page.url().split("/").at(-1)!;
}

test("accueil acheteur vide : navigation à quatre entrées et rendu à 320 px", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/acheteur");
  await expect(
    page.getByRole("heading", { name: "Mes achats, en un coup d’œil", exact: true }),
  ).toBeVisible();
  await expect(metric(page, "active")).toHaveText("0");
  await expect(metric(page, "reserved")).toHaveText("0 kg");
  await expect(metric(page, "due")).toHaveText("0 FCFA");
  await expect(
    page.getByRole("heading", { name: "Pas encore de commande", exact: true }),
  ).toBeVisible();
  const nav = page.getByRole("navigation", {
    name:
      info.project.name === "mobile"
        ? "Navigation principale mobile"
        : "Navigation principale ordinateur",
    exact: true,
  });
  await expect(nav.getByRole("link")).toHaveCount(4);
  await expect(nav.locator('[aria-current="page"]')).toHaveText("Accueil");
  await page.screenshot({ path: info.outputPath("accueil-acheteur-vide.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Consulter le marché", exact: true }).click();
  await expect(page).toHaveURL(/\/catalogue$/);
  await page
    .getByRole("navigation", { name: "Navigation principale mobile", exact: true })
    .getByRole("link", { name: "Accueil", exact: true })
    .click();
  await expect(page).toHaveURL(/\/acheteur$/);
  expect(errors).toEqual([]);
});

test("réservation, déclaration, encaissement et réception : suivi acheteur cohérent entre onglets", async ({
  page,
  context,
}, info) => {
  const dashboard = await context.newPage();
  await dashboard.goto("/acheteur");
  await expect(metric(dashboard, "active")).toHaveText("0");
  const id = await reserve(page);
  await expect(metric(dashboard, "active")).toHaveText("1");
  await expect(metric(dashboard, "reserved")).toHaveText("500 kg");
  await expect(metric(dashboard, "due")).toHaveText("0 FCFA");
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(metric(dashboard, "due")).toHaveText(amount(175000));
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await buyer.getByRole("button", { name: "Déclarer un versement", exact: true }).click();
  await buyer.getByLabel("Montant du versement (FCFA)", { exact: true }).fill("25000");
  await buyer.getByRole("checkbox").check();
  await buyer.getByRole("button", { name: "Enregistrer ma déclaration", exact: true }).click();
  await expect(finance(dashboard, "pending")).toHaveText(amount(25000));
  await expect(metric(dashboard, "due")).toHaveText(amount(175000));
  await page.getByRole("button", { name: "Vérifier ce versement", exact: true }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer l’encaissement", exact: true }).click();
  await expect(finance(dashboard, "confirmed")).toHaveText(amount(25000));
  await expect(metric(dashboard, "due")).toHaveText(amount(150000));
  for (const [start, end, status] of [
    ["Démarrer la préparation", "Oui, démarrer la préparation", "En préparation"],
    ["Marquer comme prête", "Oui, la commande est prête", "Prête"],
  ]) {
    await page.getByRole("button", { name: start, exact: true }).click();
    await page.getByRole("button", { name: end, exact: true }).click();
    await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(status);
  }
  await expect(
    dashboard.getByRole("link", { name: "Retrait à organiser 1", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Enregistrer le retrait", exact: true }).click();
  await page.getByLabel("Lieu de remise", { exact: true }).fill("Magasin de démonstration à Mboro");
  await page.locator(".fulfillment-panel").getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer la remise", exact: true }).click();
  await expect(metric(dashboard, "reserved")).toHaveText("0 kg");
  await expect(metric(dashboard, "active")).toHaveText("1");
  await buyer.getByRole("button", { name: "Confirmer la réception", exact: true }).click();
  await buyer.locator(".fulfillment-panel").getByRole("checkbox").check();
  await buyer.getByRole("button", { name: "Confirmer ma réception", exact: true }).click();
  await expect(metric(dashboard, "active")).toHaveText("0");
  await expect(metric(dashboard, "due")).toHaveText(amount(150000));
  await dashboard.getByRole("button", { name: /Toutes 1/, exact: true }).click();
  await expect(dashboard.locator(".buyer-dashboard-order .buyer-status")).toHaveText("Retirée");
  await dashboard.screenshot({
    path: info.outputPath("accueil-acheteur-activite.png"),
    fullPage: true,
  });
  await dashboard.setViewportSize({ width: 320, height: 740 });
  expect(await dashboard.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  );
  await page.goto("/agent/historique");
  await page.getByRole("button", { name: "Réinitialiser la simulation", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await expect(metric(dashboard, "due")).toHaveText("0 FCFA");
  await expect(finance(dashboard, "confirmed")).toHaveText("0 FCFA");
});

test("périmètre acheteur, quantités au gramme et soldes : transport et attente séparés", async ({
  page,
}) => {
  await seed(page, [
    order("reserve", { quantityKg: 50.001 }),
    order("confirme", {
      status: "confirmed",
      quantityKg: 100,
      mode: "delivery_request",
      payments: [payment("a", 10000), payment("b", 5000, { status: "pending" })],
    }),
    order("route", {
      status: "in_delivery",
      stockOutAt: "2026-11-04T11:00:00Z",
      mode: "delivery_request",
      deliveryPlan: plan,
      payments: [
        payment("c", 1000, { allocation: "transport" }),
        payment("d", 500, { allocation: "transport", status: "pending" }),
      ],
    }),
    order("recu-autre-producteur", {
      status: "delivered",
      quantityKg: 25,
      pricePerKg: 500,
      productsTotalXof: 12500,
      product: { ...order("x").product, product: "Tomates", producer: "Aminata Diop" },
    }),
    order("annule", { status: "cancelled", payments: [payment("ignore", 999999)] }),
    order("autre-acheteur", { buyerId: "AUTRE-ACHETEUR", payments: [payment("ignore2", 999999)] }),
  ]);
  await expect(metric(page, "active")).toHaveText("3");
  await expect(metric(page, "reserved")).toHaveText(/150,001 kg/);
  await expect(metric(page, "due")).toHaveText(amount(56500));
  await expect(finance(page, "confirmed")).toHaveText(amount(11000));
  await expect(finance(page, "pending")).toHaveText(amount(5500));
  await expect(finance(page, "products")).toHaveText(amount(55000));
  await expect(finance(page, "transport")).toHaveText(amount(1500));
  await page.getByRole("button", { name: "Réservations 2", exact: true }).click();
  await expect(page.locator(".buyer-dashboard-order")).toHaveCount(2);
  await expect(page.getByText(/52.*500 FCFA de produits/)).toBeVisible();
  await page.getByRole("button", { name: "Toutes 5", exact: true }).click();
  await expect(page.locator(".buyer-dashboard-order")).toHaveCount(5);
  await expect(page.locator(".buyer-dashboard-orders")).toContainText("Aminata Diop");
  await expect(page.locator(".buyer-dashboard-orders")).not.toContainText("CMD-AUTRE-ACHETEUR");
});

test("actions de livraison et de retrait, cinq commandes récentes maximum, aucune mutation", async ({
  page,
}, info) => {
  await seed(page, [
    order("retrait", { status: "ready", createdAt: "2026-11-04T17:00:00Z" }),
    order("proposition", {
      status: "ready",
      mode: "delivery_request",
      deliveryPlan: { ...plan, status: "pending" },
      createdAt: "2026-11-04T16:00:00Z",
    }),
    order("remise", {
      status: "awaiting_receipt",
      stockOutAt: "2026-11-04T11:00:00Z",
      createdAt: "2026-11-04T15:00:00Z",
    }),
    order("attente-depart", {
      status: "ready",
      mode: "delivery_request",
      deliveryPlan: plan,
      createdAt: "2026-11-04T14:00:00Z",
    }),
    order("modification", {
      status: "ready",
      mode: "delivery_request",
      deliveryPlan: { ...plan, status: "changes_requested" },
      createdAt: "2026-11-04T13:00:00Z",
    }),
    order("ancienne", { createdAt: "2026-11-01T10:00:00Z" }),
  ]);
  await expect(page.locator(".buyer-dashboard-order")).toHaveCount(5);
  await expect(page.locator(".buyer-dashboard-orders")).not.toContainText("CMD-ANCIENNE");
  await expect(
    page.getByRole("link", { name: "Réception à confirmer 1", exact: true }),
  ).toHaveAttribute("href", "/commandes/remise");
  await expect(
    page.getByRole("link", { name: "Livraison à examiner 1", exact: true }),
  ).toHaveAttribute("href", "/commandes/proposition");
  await expect(
    page.getByRole("link", { name: "Retrait à organiser 1", exact: true }),
  ).toHaveAttribute("href", "/commandes/retrait");
  await page.screenshot({ path: info.outputPath("accueil-acheteur-etapes.png"), fullPage: true });
  await page.getByRole("link", { name: "Livraison à examiner 1", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Examiner la proposition", exact: true }),
  ).toBeVisible();
});

test("annulation : réservation libérée et historique conservé dans Toutes", async ({
  page,
  context,
}) => {
  const id = await reserve(page, "250");
  const dashboard = await context.newPage();
  await dashboard.goto("/acheteur");
  await expect(metric(dashboard, "reserved")).toHaveText("250 kg");
  await page.getByRole("button", { name: "Annuler la réservation", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer l’annulation", exact: true }).click();
  await expect(metric(dashboard, "reserved")).toHaveText("0 kg");
  await expect(metric(dashboard, "active")).toHaveText("0");
  await dashboard.getByRole("button", { name: "Toutes 1", exact: true }).click();
  await expect(dashboard.locator(".buyer-dashboard-order .buyer-status")).toHaveText("Annulée");
  await dashboard.reload();
  await expect(metric(dashboard, "due")).toHaveText("0 FCFA");
  await expect(dashboard.getByRole("link", { name: /Règlements à suivre/ })).toHaveCount(0);
  expect(id).toBeTruthy();
});

test("erreur de lecture et reprise, lecture hors réseau, exclusion du cache PWA", async ({
  page,
  context,
}) => {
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
  await page.goto("/acheteur");
  await expect(page.locator(".error-message[role=alert]")).toBeVisible();
  await expect(page.locator("[data-buyer-metric]")).toHaveCount(0);
  await page.getByRole("button", { name: "Réessayer", exact: true }).click();
  await expect(metric(page, "active")).toHaveText("0");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const cached = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map((request) => new URL(request.url).pathname),
        ),
      )
    ).flat(),
  );
  expect(cached).not.toContain("/acheteur");
  await context.setOffline(true);
  await expect(page.locator(".dashboard-offline")).toBeVisible();
  await page.getByRole("button", { name: "Réservations 0", exact: true }).click();
  await expect(metric(page, "due")).toHaveText("0 FCFA");
  await context.setOffline(false);
  await expect(page.locator(".dashboard-offline")).toHaveCount(0);
});
