import { expect, test, type Page } from "@playwright/test";

async function createOrder(page: Page, lot = "LOT-001", quantity = "500") {
  await page.goto(`/commandes/nouvelle?lot=${lot}&quantite=${quantity}`);
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  await expect(
    page.getByText("Votre quantité est réservée en démo", { exact: true }),
  ).toBeVisible();
  return page.url().split("/").at(-1)!;
}
async function change(
  page: Page,
  label: string,
  confirmation: string,
  status: string,
  note?: string,
) {
  await page.getByRole("button", { name: label, exact: true }).click();
  if (note)
    await page.getByLabel("Précision pour le suivi (facultatif)", { exact: true }).fill(note);
  await page.getByRole("button", { name: confirmation, exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(status);
}

test("cycle producteur : confirmation, préparation et prêt partagés avec l’acheteur", async ({
  page,
  context,
}) => {
  const id = await createOrder(page);
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await page.goto(`/producteur/commandes/${id}`);
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "À confirmer",
  );
  await expect(
    page.getByRole("button", { name: "Démarrer la préparation", exact: true }),
  ).toHaveCount(0);
  await change(page, "Confirmer la commande", "Oui, confirmer la commande", "Confirmée");
  await expect(buyer.locator(".buyer-order-heading .buyer-status")).toHaveText("Confirmée");
  await expect(
    buyer.getByRole("button", { name: "Annuler la réservation", exact: true }),
  ).toHaveCount(0);
  await change(
    page,
    "Démarrer la préparation",
    "Oui, démarrer la préparation",
    "En préparation",
    "Tri et conditionnement en cours",
  );
  await expect(
    buyer.getByRole("heading", { name: "Votre commande est en préparation" }),
  ).toBeVisible();
  await expect(buyer.locator(".order-shared-history")).toContainText(
    "Tri et conditionnement en cours",
  );
  await change(page, "Marquer comme prête", "Oui, la commande est prête", "Prête");
  await expect(buyer.getByRole("heading", { name: "Commande prête pour retrait" })).toBeVisible();
  await expect(page.locator(".order-shared-history > li")).toHaveCount(4);
  await page.reload();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText("Prête");
  await page.goto("/agent/lots/LOT-001");
  await expect(page.locator(".agent-stock-grid dd").nth(1)).toHaveText(/2[\s\u202f\u00a0]000 kg/);
  await expect(page.locator(".agent-stock-grid dd").nth(2)).toHaveText(/1[\s\u202f\u00a0]000 kg/);
  await buyer.goto("/commandes");
  await buyer.getByRole("button", { name: "En cours", exact: true }).click();
  await expect(buyer.locator(".buyer-order-row")).toHaveCount(1);
});

test("refus avant acceptation : motif requis et restitution exacte", async ({ page, context }) => {
  const id = await createOrder(page, "LOT-001", "250");
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Refuser la commande", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer le refus", exact: true }).click();
  await expect(page.getByLabel("Motif du refus", { exact: true })).toBeFocused();
  await page
    .getByLabel("Motif du refus", { exact: true })
    .fill("Conditionnement demandé indisponible");
  await page.getByRole("button", { name: "Confirmer le refus", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText("Annulée");
  await expect(page.locator(".order-shared-history > li")).toHaveCount(2);
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await expect(buyer.locator(".buyer-status")).toHaveText("Annulée");
  await expect(
    buyer.getByText("Motif : Conditionnement demandé indisponible", { exact: true }),
  ).toBeVisible();
  await expect(buyer.locator(".order-shared-history")).toContainText("Moussa Ndiaye");
  await page.goto("/agent/lots/LOT-001");
  await expect(page.locator(".agent-stock-grid dd").nth(2)).toHaveText("500 kg");
});

test("espace producteur : seuls les lots du propriétaire sont traitables", async ({ page }) => {
  const id = await createOrder(page, "LOT-002", "50");
  await page.goto("/producteur/commandes");
  await expect(
    page.getByRole("heading", { name: "Aucune commande reçue", exact: true }),
  ).toBeVisible();
  await page.goto(`/producteur/commandes/${id}`);
  await expect(
    page.getByRole("heading", { name: "Commande indisponible", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmer la commande", exact: true }),
  ).toHaveCount(0);
});

test("annulation acheteur pendant la confirmation : pas de réactivation de commande", async ({
  page,
  context,
}) => {
  const id = await createOrder(page);
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await buyer.getByRole("button", { name: "Annuler la réservation", exact: true }).click();
  await buyer.getByRole("button", { name: "Confirmer l’annulation", exact: true }).click();
  await expect(buyer.locator(".buyer-status")).toHaveText("Annulée");
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Cette commande a évolué" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText("Annulée");
  await expect(page.locator(".order-shared-history > li")).toHaveCount(2);
});

test("deux confirmations concurrentes : une seule transition enregistrée", async ({
  page,
  context,
}) => {
  const id = await createOrder(page);
  const other = await context.newPage();
  await page.goto(`/producteur/commandes/${id}`);
  await other.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await other.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "Confirmée",
  );
  await other.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(
    other.getByRole("alert").filter({ hasText: "Cette commande a évolué" }),
  ).toBeVisible();
  await other.reload();
  await expect(other.locator(".order-shared-history > li")).toHaveCount(2);
});

test("échec d’écriture d’un refus : réservation et historique inchangés", async ({ page }) => {
  const id = await createOrder(page);
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Refuser la commande", exact: true }).click();
  await page
    .getByLabel("Motif du refus", { exact: true })
    .fill("Commande impossible dans ce conditionnement");
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "orders")
        throw new DOMException("Stockage de test plein", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await page.getByRole("button", { name: "Confirmer le refus", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "La mise à jour n’a pas été enregistrée" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "À confirmer",
  );
  await expect(page.locator(".order-shared-history > li")).toHaveCount(1);
  await page.goto("/agent/lots/LOT-001");
  await expect(page.locator(".agent-stock-grid dd").nth(2)).toHaveText(/1[\s\u202f\u00a0]000 kg/);
});

test("hors connexion : aucune transition en attente de synchronisation", async ({
  page,
  context,
}) => {
  const id = await createOrder(page);
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await context.setOffline(true);
  await expect(
    page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }),
  ).toBeDisabled();
  await context.setOffline(false);
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "Confirmée",
  );
  await expect(page.locator(".order-shared-history > li")).toHaveCount(2);
});

test("commandes précédentes sans version ni activités : historique conservé", async ({ page }) => {
  const id = await createOrder(page);
  await page.evaluate(async (id) => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("emad-agri-stock-demo-v1");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction("orders", "readwrite");
        const store = transaction.objectStore("orders");
        const get = store.get(id);
        get.onsuccess = () => {
          const order = get.result;
          delete order.version;
          delete order.activities;
          store.put(order);
        };
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () => reject(transaction.error);
      };
    });
  }, id);
  await page.goto(`/producteur/commandes/${id}`);
  await expect(page.locator(".order-shared-history > li")).toHaveCount(1);
  await change(page, "Confirmer la commande", "Oui, confirmer la commande", "Confirmée");
  await expect(page.locator(".order-shared-history > li")).toHaveCount(2);
  await expect(page.locator(".order-shared-history")).toContainText(
    "Réservation locale enregistrée",
  );
});

test("commandes reçues : filtres, recherche et captures aux formats mobile et ordinateur", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const id = await createOrder(page);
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
  await page.goto("/producteur/commandes");
  await expect(page.locator(".producer-order-row")).toHaveCount(1);
  await capture("commandes-recues");
  await page.getByRole("button", { name: /À confirmer/ }).click();
  await expect(page.locator(".producer-order-row")).toHaveCount(1);
  await page.getByRole("searchbox").fill("produit introuvable");
  await expect(
    page.getByRole("heading", { name: "Aucune commande dans cette sélection" }),
  ).toBeVisible();
  await page.getByRole("searchbox").fill("");
  await page.locator(".producer-order-row").click();
  await capture("detail-recu");
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await capture("confirmation");
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "Confirmée",
  );
  await change(page, "Démarrer la préparation", "Oui, démarrer la préparation", "En préparation");
  await capture("preparation");
  await change(page, "Marquer comme prête", "Oui, la commande est prête", "Prête");
  await capture("prete");
  await page.goto("/producteur/commandes");
  await page.getByRole("button", { name: /Prêtes/ }).click();
  await expect(page.locator(".producer-order-row")).toHaveCount(1);
  await page.goto(`/commandes/${id}`);
  await expect(page.getByRole("heading", { name: "Commande prête pour retrait" })).toBeVisible();
  expect(errors).toEqual([]);
});
