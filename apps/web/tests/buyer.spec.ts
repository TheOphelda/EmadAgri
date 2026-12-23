import { expect, test, type Page } from "@playwright/test";
import { demoLots } from "../src/lib/demo/lots";

async function review(page: Page, quantity = "500", lot = "LOT-001") {
  await page.goto(`/commandes/nouvelle?lot=${lot}&quantite=${quantity}`);
  await expect(page.getByRole("heading", { name: "Votre commande", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Vérifier la commande", exact: true }),
  ).toBeVisible();
}
async function reserve(page: Page) {
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  await expect(
    page.getByText("Votre quantité est réservée en démo", { exact: true }),
  ).toBeVisible();
  return page.url();
}

test("fiche, récapitulatif et réservation : quantités et montant cohérents", async ({
  page,
  context,
}) => {
  await page.goto("/catalogue/LOT-001");
  await page.getByLabel("Quantité souhaitée", { exact: true }).fill("500");
  await page.getByRole("button", { name: "Commander ce lot", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/nouvelle\?/);
  const observer = await context.newPage();
  await observer.goto("/catalogue/LOT-001");
  await expect(observer.locator(".detail-facts")).toContainText(/1[\s\u202f\u00a0]500 kg/);
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.locator(".buyer-summary")).toContainText(/175[\s\u202f\u00a0]000 FCFA/);
  await reserve(page);
  await page.reload();
  await expect(
    page.getByText("Votre quantité est réservée en démo", { exact: true }),
  ).toBeVisible();
  await observer.reload();
  await expect(observer.locator(".detail-facts")).toContainText(/1[\s\u202f\u00a0]000 kg/);
  await page.goto("/agent/lots/LOT-001");
  await expect(page.locator(".agent-stock-grid dd").nth(1)).toHaveText(/2[\s\u202f\u00a0]000 kg/);
  await expect(page.locator(".agent-stock-grid dd").nth(2)).toHaveText(/1[\s\u202f\u00a0]000 kg/);
  await page.goto("/commandes");
  await expect(page.locator(".buyer-order-row")).toHaveCount(1);
});

test("annulation : seule la quantité de la commande est libérée", async ({ page }) => {
  await review(page, "250");
  const first = await reserve(page);
  await review(page, "100");
  await reserve(page);
  await page.goto(first);
  await page.getByRole("button", { name: "Annuler la réservation", exact: true }).click();
  await page.getByRole("button", { name: "Garder ma réservation", exact: true }).click();
  await expect(page.locator(".buyer-status")).toHaveText("Réservée");
  await page.getByRole("button", { name: "Annuler la réservation", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer l’annulation", exact: true }).click();
  await expect(page.locator(".buyer-status")).toHaveText("Annulée");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Annuler la réservation", exact: true }),
  ).toHaveCount(0);
  await page.goto("/agent/lots/LOT-001");
  await expect(page.locator(".agent-stock-grid dd").nth(2)).toHaveText("600 kg");
  await expect(page.locator(".agent-stock-grid dd").nth(3)).toHaveText(/1[\s\u202f\u00a0]400 kg/);
  await page.goto("/commandes");
  await page.getByRole("button", { name: "Annulées", exact: true }).click();
  await expect(page.locator(".buyer-order-row")).toHaveCount(1);
  await page.getByRole("button", { name: "En cours", exact: true }).click();
  await expect(page.locator(".buyer-order-row")).toHaveCount(1);
});

test("contrôles : minimum, stock disponible et quantité invalide", async ({ page }) => {
  await page.goto("/commandes/nouvelle?lot=LOT-001&quantite=49");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByLabel("Quantité souhaitée", { exact: true })).toBeFocused();
  await expect(
    page.getByText("Le minimum pour ce lot est de 50 kg.", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Quantité souhaitée", { exact: true }).fill("1501");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.locator(".buyer-field-error")).toContainText("disponibles");
  await page.getByLabel("Quantité souhaitée", { exact: true }).fill("50,1234");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.locator(".buyer-field-error")).toContainText("3 décimales");
  await page.goto("/commandes/nouvelle?lot=LOT-005&quantite=100");
  await expect(page.getByRole("heading", { name: "Ce lot n’est pas disponible" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuer", exact: true })).toHaveCount(0);
});

test("livraison : lieu requis, tarif à confirmer et aucun paiement simulé", async ({ page }) => {
  await page.goto("/commandes/nouvelle?lot=LOT-001&quantite=50,001");
  await page.getByRole("radio", { name: /Demander une livraison/ }).check();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByLabel("Lieu de livraison souhaité", { exact: true })).toBeFocused();
  await page
    .getByLabel("Lieu de livraison souhaité", { exact: true })
    .fill("Dakar, point de livraison de démonstration");
  await page.getByText("Ajouter une précision", { exact: false }).click();
  await page
    .getByLabel("Votre précision", { exact: true })
    .fill("Retrait à convenir après confirmation");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.locator(".buyer-summary")).toContainText("À confirmer");
  await expect(page.locator(".buyer-summary")).toContainText(/17[\s\u202f\u00a0]500 FCFA/);
  await expect(page.locator(".buyer-review-data")).toContainText("Dakar");
  await reserve(page);
  await expect(page.getByRole("heading", { name: "Livraison demandée" })).toBeVisible();
  await expect(
    page.getByText("Disponibilité et tarif à confirmer. Aucun transport n’est réservé."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /payer/i })).toHaveCount(0);
});

test("deux réservations concurrentes : la dernière disponibilité n’est pas survendue", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await review(page, "200", "LOT-004");
  await review(other, "200", "LOT-004");
  await reserve(page);
  await other.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(
    other.getByRole("alert").filter({ hasText: "Le stock ou le prix a changé" }),
  ).toBeVisible();
  await other.goto("/catalogue/LOT-004");
  await expect(other.locator(".detail-facts")).toContainText("100 kg");
  await other.goto("/commandes");
  await expect(other.locator(".buyer-order-row")).toHaveCount(1);
});

test("échec d’écriture du stock : la commande et la réservation sont annulées ensemble", async ({
  page,
}) => {
  await review(page);
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "lots")
        throw new DOMException("Stockage de test plein", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "La réservation n’a pas été enregistrée" }),
  ).toBeVisible();
  await page.reload();
  await page.goto("/commandes");
  await expect(page.getByRole("heading", { name: "Pas encore de commande" })).toBeVisible();
  await page.goto("/catalogue/LOT-001");
  await expect(page.locator(".detail-facts")).toContainText(/1[\s\u202f\u00a0]500 kg/);
});

test("hors connexion : aucune réservation en file locale", async ({ page, context }) => {
  await review(page);
  await context.setOffline(true);
  await expect(
    page.getByRole("button", { name: "Confirmer la réservation", exact: true }),
  ).toBeDisabled();
  await expect(page.getByText("Reconnectez-vous pour réserver.", { exact: true })).toBeVisible();
  await context.setOffline(false);
  await reserve(page);
  await context.setOffline(true);
  await expect(
    page.getByRole("button", { name: "Annuler la réservation", exact: true }),
  ).toBeDisabled();
  await context.setOffline(false);
});

test("migration : l’ajout des commandes conserve les stocks du prototype agent", async ({
  page,
}) => {
  await page.goto("/connexion");
  await page.evaluate(
    async (lots) => {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("emad-agri-stock-demo-v1", 1);
        request.onupgradeneeded = () => {
          request.result.createObjectStore("lots", { keyPath: "id" });
          const events = request.result.createObjectStore("events", { keyPath: "id" });
          events.createIndex("lotId", "lotId");
          events.createIndex("createdAt", "createdAt");
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction("lots", "readwrite");
          for (const lot of lots) transaction.objectStore("lots").put(lot);
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      });
    },
    demoLots.map((lot) => ({
      ...lot,
      version: 2,
      ...(lot.id === "LOT-001" ? { verifiedKg: 1800 } : {}),
    })),
  );
  await review(page, "50");
  await reserve(page);
  await page.goto("/agent/lots/LOT-001");
  await expect(page.locator(".agent-stock-grid dd").nth(1)).toHaveText(/1[\s\u202f\u00a0]800 kg/);
  await expect(page.locator(".agent-stock-grid dd").nth(2)).toHaveText("550 kg");
});

test("réinitialisation : commandes effacées et stock initial restauré", async ({ page }) => {
  await review(page);
  await reserve(page);
  await page.goto("/agent/historique");
  await page.getByRole("button", { name: "Réinitialiser la simulation", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Aucune opération locale", exact: true }),
  ).toBeVisible();
  await page.goto("/commandes");
  await expect(page.getByRole("heading", { name: "Pas encore de commande" })).toBeVisible();
  await page.goto("/catalogue/LOT-001");
  await expect(page.locator(".detail-facts")).toContainText(/1[\s\u202f\u00a0]500 kg/);
});

test("parcours acheteur : captures mobile, ordinateur et absence de débordement à 320 px", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  async function capture(name: string) {
    await page.evaluate(() =>
      Promise.all(
        Array.from(document.images).map((image) => image.decode().catch(() => undefined)),
      ),
    );
    await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
    await page.setViewportSize({ width: 320, height: 740 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    await page.setViewportSize(testInfo.project.use.viewport!);
  }
  await page.goto("/catalogue/LOT-001");
  await expect(page.getByRole("button", { name: "Commander ce lot" })).toBeVisible();
  await capture("produit");
  await page.getByLabel("Quantité souhaitée", { exact: true }).fill("500");
  await page.getByRole("button", { name: "Commander ce lot" }).click();
  await expect(page.getByRole("heading", { name: "Votre commande", exact: true })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navigation principale mobile", exact: true }),
  ).toHaveCount(0);
  await capture("commande");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Vérifier la commande", exact: true }),
  ).toBeVisible();
  await capture("recapitulatif");
  await reserve(page);
  await capture("reservation");
  await page.goto("/commandes");
  await expect(page.locator(".buyer-order-row")).toHaveCount(1);
  await capture("commandes");
  expect(errors).toEqual([]);
});
