import { expect, test, type Page } from "@playwright/test";
import { demoLots } from "../src/lib/demo/lots";
import type { DemoOrder } from "../src/lib/buyer/types";

async function edit(page: Page, path = "/profil") {
  await page.goto(path);
  await page.getByRole("button", { name: "Modifier mon profil", exact: true }).click();
}
async function save(page: Page) {
  await page.getByRole("button", { name: "Enregistrer mon profil", exact: true }).click();
  await expect(page.locator(".account-result")).toContainText("Profil enregistré");
}
async function reserve(page: Page) {
  await page.goto("/commandes/nouvelle?lot=LOT-001&quantite=500");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  return page.url().split("/").at(-1)!;
}
async function business(page: Page) {
  return page.evaluate(
    async () =>
      new Promise<string>((resolve, reject) => {
        const r = indexedDB.open("emad-agri-stock-demo-v1");
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction(["orders", "lots", "events", "notificationReads"]);
          const data = ["orders", "lots", "events", "notificationReads"].map((name) =>
            tx.objectStore(name).getAll(),
          );
          tx.oncomplete = () => {
            db.close();
            resolve(JSON.stringify(data.map((item) => item.result)));
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
}

test("profils et paramètres : navigation correcte, captures et 320 px", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["/profil", "/acheteur/profil"]) {
    await page.goto(path);
    await expect(page.locator(".account-identity h2")).toBeVisible();
    await page.screenshot({
      path: info.outputPath(
        `${path.startsWith("/acheteur") ? "acheteur" : "producteur"}-profil.png`,
      ),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Modifier mon profil", exact: true }).click();
    await page.setViewportSize({ width: 320, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.getByRole("button", { name: "Annuler les modifications", exact: true }).click();
    await page.getByRole("link", { name: /Préférences de l’application/ }).click();
    await expect(
      page.getByRole("heading", { name: "Paramètres du compte", exact: true }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.setViewportSize(info.project.use.viewport!);
    await page.screenshot({
      path: info.outputPath(
        `${path.startsWith("/acheteur") ? "acheteur" : "producteur"}-parametres.png`,
      ),
      fullPage: true,
    });
    const nav = page.getByRole("navigation", {
      name:
        info.project.name === "mobile"
          ? "Navigation principale mobile"
          : "Navigation principale ordinateur",
      exact: true,
    });
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveText(
      path.startsWith("/acheteur") ? "Compte" : "Profil",
    );
  }
  await expect(page.getByRole("button", { name: /déconnecter|supprimer mon compte/i })).toHaveCount(
    0,
  );
  expect(errors).toEqual([]);
});

test("nom et coordonnées producteur : persistance sans changement des lots, commandes ou lectures", async ({
  page,
  context,
}) => {
  await reserve(page);
  const before = await business(page);
  await edit(page);
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("Awa Ndiaye");
  await page.getByLabel("Téléphone de contact (facultatif)", { exact: true }).fill("77 123 45 67");
  await page.getByLabel("E-mail (facultatif)", { exact: true }).fill("awa@example.test");
  await page.getByLabel("Région (facultatif)", { exact: true }).selectOption("Saint-Louis");
  await page.getByLabel("Localité (facultatif)", { exact: true }).fill("Gandon");
  await save(page);
  expect(await business(page)).toBe(before);
  await page.reload();
  await expect(page.locator(".account-identity h2")).toHaveText("Awa Ndiaye");
  await expect(page.locator(".account-facts")).toContainText("+221771234567");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bonjour, Awa", exact: true })).toBeVisible();
  await expect(page.locator(".dashboard-stock-row")).toHaveCount(2);
  await expect(page.locator(".dashboard-recent-orders > a")).toHaveCount(1);
  await page.goto("/notifications");
  await expect(page.locator(".notification-item")).toHaveCount(1);
  const buyer = await context.newPage();
  await buyer.goto("/acheteur/profil");
  await expect(buyer.locator(".account-identity h2")).toHaveText("Acheteur de démonstration");
});

test("profil acheteur : champs validés, structure professionnelle et effacement des coordonnées", async ({
  page,
}) => {
  await edit(page, "/acheteur/profil");
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("A");
  await page.getByRole("button", { name: "Enregistrer mon profil", exact: true }).click();
  await expect(page.getByLabel("Nom d’affichage", { exact: true })).toBeFocused();
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("Ndeye Diop");
  await page.getByLabel("Type d’acheteur", { exact: true }).selectOption("business");
  await page.getByRole("button", { name: "Enregistrer mon profil", exact: true }).click();
  await expect(page.getByLabel("Nom de la structure", { exact: true })).toBeFocused();
  await page.getByLabel("Nom de la structure", { exact: true }).fill("Commerce de démonstration");
  await page.getByLabel("Téléphone de contact (facultatif)", { exact: true }).fill("123");
  await page.getByRole("button", { name: "Enregistrer mon profil", exact: true }).click();
  await expect(page.getByLabel("Téléphone de contact (facultatif)", { exact: true })).toBeFocused();
  await page
    .getByLabel("Téléphone de contact (facultatif)", { exact: true })
    .fill("+221 78 123 45 67");
  await page.getByLabel("E-mail (facultatif)", { exact: true }).fill("invalide");
  await page.getByRole("button", { name: "Enregistrer mon profil", exact: true }).click();
  await expect(page.getByLabel("E-mail (facultatif)", { exact: true })).toBeFocused();
  await page.getByLabel("E-mail (facultatif)", { exact: true }).fill("ndeye@example.test");
  await page
    .getByLabel("Adresse ou point de repère (facultatif)", { exact: true })
    .fill("Dakar, point de repère de démonstration");
  await save(page);
  await expect(page.locator(".account-identity")).toContainText("Acheteur professionnel");
  await page.getByRole("button", { name: "Modifier mon profil", exact: true }).click();
  await page.getByLabel("Type d’acheteur", { exact: true }).selectOption("individual");
  await page.getByLabel("Téléphone de contact (facultatif)", { exact: true }).fill("");
  await page.getByLabel("E-mail (facultatif)", { exact: true }).fill("");
  await save(page);
  await expect(page.locator(".account-facts")).not.toContainText("Commerce de démonstration");
  await expect(page.locator(".account-facts")).not.toContainText("ndeye@example.test");
  const keys = await page.evaluate(
    async () =>
      new Promise<string[]>((resolve, reject) => {
        const r = indexedDB.open("emad-agri-stock-demo-v1");
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction("accounts"),
            get = tx.objectStore("accounts").get("BUYER-DEMO-01");
          tx.oncomplete = () => {
            db.close();
            resolve(Object.keys(get.result));
          };
        };
      }),
  );
  expect(keys).not.toContain("password");
  expect(keys).not.toContain("confirmation");
  expect(keys).not.toContain("token");
});

test("deux modifications concurrentes : saisie conservée et écrasement refusé", async ({
  page,
  context,
}) => {
  await edit(page);
  const other = await context.newPage();
  await edit(other);
  await other.getByLabel("Nom d’affichage", { exact: true }).fill("Bamba Fall");
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("Awa Ndiaye");
  await save(page);
  await expect(other.locator(".account-conflict")).toBeVisible();
  await expect(other.getByLabel("Nom d’affichage", { exact: true })).toHaveValue("Bamba Fall");
  await other.getByRole("button", { name: "Enregistrer mon profil", exact: true }).click();
  await expect(other.locator(".account-error")).toContainText("autre onglet");
  await page.reload();
  await expect(page.locator(".account-identity h2")).toHaveText("Awa Ndiaye");
  await other.getByRole("button", { name: "Recharger les informations", exact: true }).click();
  await expect(other.getByLabel("Nom d’affichage", { exact: true })).toHaveValue("Awa Ndiaye");
  await other.getByLabel("Nom d’affichage", { exact: true }).fill("Bamba Fall");
  await save(other);
  await expect(page.locator(".account-identity h2")).toHaveText("Bamba Fall");
});

test("préférences persistantes : vue non lue et animations, séparées par espace", async ({
  page,
}) => {
  const id = await reserve(page);
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await page.goto("/acheteur/notifications");
  await page.getByRole("button", { name: "Tout marquer comme lu", exact: true }).click();
  await expect(page.locator(".notification-item.unread")).toHaveCount(0);
  const before = await business(page);
  await page.goto("/acheteur/profil/parametres");
  await page.getByRole("radio", { name: "Les notifications non lues", exact: true }).check();
  await page.getByRole("checkbox", { name: /Réduire les animations/ }).check();
  await page.getByRole("button", { name: "Enregistrer les préférences", exact: true }).click();
  await expect(page.locator(".account-result")).toContainText("Préférences enregistrées");
  expect(await business(page)).toBe(before);
  await page.goto("/acheteur/notifications");
  await expect(page.getByRole("button", { name: "Non lues", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("heading", { name: "Aucune notification non lue", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Toutes", exact: true }).click();
  await expect(page.locator(".notification-item.read")).toHaveCount(1);
  await page.goto("/catalogue");
  await expect(page.locator("html")).toHaveAttribute("data-account-reduce-motion", "true");
  await page.goto("/profil/parametres");
  await expect(
    page.getByRole("radio", { name: "Toutes les notifications", exact: true }),
  ).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Réduire les animations/ })).not.toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-account-reduce-motion", "false");
});

test("réinitialisation du profil isolée et réinitialisation métier sans perte des préférences", async ({
  page,
}) => {
  await edit(page);
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("Awa Ndiaye");
  await save(page);
  await edit(page, "/acheteur/profil");
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("Ndeye Diop");
  await save(page);
  await reserve(page);
  const before = await business(page);
  await page.goto("/acheteur/profil/parametres");
  await page.getByRole("button", { name: "Réinitialiser ce profil local", exact: true }).click();
  await page.getByRole("button", { name: "Conserver mon profil", exact: true }).click();
  await page.getByRole("button", { name: "Réinitialiser ce profil local", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirmer la réinitialisation du profil", exact: true })
    .click();
  await expect(page).toHaveURL(/\/acheteur\/profil$/);
  await expect(page.locator(".account-identity h2")).toHaveText("Acheteur de démonstration");
  expect(await business(page)).toBe(before);
  await page.goto("/profil");
  await expect(page.locator(".account-identity h2")).toHaveText("Awa Ndiaye");
  await page.goto("/agent/historique");
  await page.getByRole("button", { name: "Réinitialiser la simulation", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await page.goto("/profil");
  await expect(page.locator(".account-identity h2")).toHaveText("Awa Ndiaye");
});

test("écriture impossible puis sauvegarde hors connexion : aucun faux succès", async ({
  page,
  context,
}) => {
  await edit(page);
  const before = await business(page);
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("Awa Ndiaye");
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "accounts")
        throw new DOMException("Stockage indisponible", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await page.getByRole("button", { name: "Enregistrer mon profil", exact: true }).click();
  await expect(page.locator(".account-error")).toContainText("n’a pas été enregistré");
  await expect(page.locator(".account-result")).toHaveCount(0);
  expect(await business(page)).toBe(before);
  await page.reload();
  await expect(page.locator(".account-identity h2")).toHaveText("Moussa Ndiaye");
  await page.getByRole("button", { name: "Modifier mon profil", exact: true }).click();
  await page.getByLabel("Nom d’affichage", { exact: true }).fill("Awa Ndiaye");
  await context.setOffline(true);
  await save(page);
  await expect(page.locator(".account-notice")).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator(".account-identity h2")).toHaveText("Awa Ndiaye");
});

test("migration version 3 : lecture et commandes conservées, profils exclus du cache PWA", async ({
  page,
}) => {
  const oldOrder: DemoOrder = {
    id: "ancien",
    reference: "CMD-ANCIEN",
    lotId: "LOT-001",
    buyerId: "BUYER-DEMO-01",
    status: "confirmed",
    version: 3,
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
    activities: [
      {
        id: "confirmed",
        status: "confirmed",
        at: "2026-11-04T11:00:00Z",
        actorId: "PRODUCER-DEMO-01",
        actorName: "Moussa Ndiaye",
        role: "producer",
        note: "",
      },
    ],
  };
  await page.goto("/connexion");
  await page.evaluate(
    async (data) =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open("emad-agri-stock-demo-v1", 30);
        r.onupgradeneeded = () => {
          const db = r.result;
          db.createObjectStore("lots", { keyPath: "id" });
          const events = db.createObjectStore("events", { keyPath: "id" });
          events.createIndex("lotId", "lotId");
          events.createIndex("createdAt", "createdAt");
          const orders = db.createObjectStore("orders", { keyPath: "id" });
          for (const key of ["lotId", "buyerId", "createdAt", "status"])
            orders.createIndex(key, key);
          const reads = db.createObjectStore("notificationReads", { keyPath: "id" });
          reads.createIndex("scope", "scope");
        };
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction(["lots", "orders", "notificationReads"], "readwrite");
          for (const lot of data.lots) tx.objectStore("lots").put(lot);
          tx.objectStore("orders").put(data.order);
          tx.objectStore("notificationReads").put({
            id: "buyer:BUYER-DEMO-01:ancien:confirmed",
            scope: "buyer:BUYER-DEMO-01",
            readAt: "2026-11-04T12:00:00Z",
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { lots: demoLots.map((lot) => ({ ...lot, version: 2 })), order: oldOrder },
  );
  await page.goto("/acheteur/notifications");
  await expect(page.locator(".notification-item.read")).toHaveCount(1);
  await page.goto("/commandes/ancien");
  await expect(page.locator(".buyer-order-heading .buyer-status")).toHaveText("Confirmée");
  for (const path of [
    "/profil",
    "/profil/parametres",
    "/acheteur/profil",
    "/acheteur/profil/parametres",
  ]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
  }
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
  expect(
    cached.some(
      (path) =>
        path === "/profil" || path.startsWith("/profil/") || path.startsWith("/acheteur/profil"),
    ),
  ).toBe(false);
});
