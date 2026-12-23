import { expect, test, type Page } from "@playwright/test";

async function prepare(page: Page, quantity: string, reason = "Contrôle terrain de démonstration") {
  await page.locator("#stock-quantity").fill(quantity);
  const method = page.getByLabel("Méthode de contrôle", { exact: true });
  if (await method.count()) await method.selectOption("weighing");
  await page.locator("#stock-reason").fill(reason);
  await page.getByRole("button", { name: "Vérifier le récapitulatif" }).click();
}
async function confirm(page: Page) {
  await page.getByRole("button", { name: "Confirmer la simulation", exact: true }).click();
  await expect(
    page.getByText("Simulation enregistrée sur cet appareil", { exact: true }),
  ).toBeVisible();
}

test("secteur agent : filtres, producteur propriétaire et lot hors secteur", async ({ page }) => {
  await page.goto("/profil");
  await page.getByRole("link", { name: "Ouvrir l’espace agent de démonstration" }).click();
  await expect(page.getByRole("heading", { name: "Ma tournée terrain" })).toBeVisible();
  await page.getByRole("link", { name: "Consulter les lots", exact: true }).click();
  await expect(page.locator(".agent-lot-row")).toHaveCount(3);
  await page.getByLabel("Producteur", { exact: true }).selectOption("Moussa Ndiaye");
  await expect(page.locator(".agent-lot-row")).toHaveCount(2);
  await page.getByRole("button", { name: "À vérifier", exact: true }).click();
  await expect(page.locator(".agent-lot-row")).toHaveCount(1);
  await expect(page.locator(".agent-lot-row")).toContainText("LOT-005");
  await page.getByRole("searchbox").fill("carottes");
  await expect(page.getByRole("heading", { name: "Aucun lot trouvé" })).toBeVisible();
  await page.goto("/agent/lots/LOT-002");
  await expect(
    page.getByRole("heading", { name: "Lot indisponible dans ce secteur" }),
  ).toBeVisible();
  await expect(page.locator("#stock-quantity")).toHaveCount(0);
});

test("vérification : confirmation explicite, historique, catalogue et producteur cohérents", async ({
  page,
}) => {
  await page.goto("/agent/lots/LOT-005");
  await expect(page.locator(".agent-stock-grid")).toContainText("Non publié");
  await prepare(page, "580", "Pesée sur place : écart de 20 kg constaté");
  await page.getByRole("button", { name: "Revenir à la saisie", exact: true }).click();
  await expect(page.locator(".agent-stock-grid")).toContainText("Non publié");
  await expect(page.locator("#stock-quantity")).toHaveValue("580");
  await page.getByRole("button", { name: "Vérifier le récapitulatif" }).click();
  await confirm(page);
  await expect(page.locator(".agent-stock-grid")).toContainText("580");
  await expect(page.locator(".agent-owner")).toContainText("Moussa Ndiaye");
  await expect(page.locator(".stock-timeline")).toContainText("Awa Diop");
  await expect(page.locator(".stock-timeline")).toContainText("écart de 20 kg");
  await page.reload();
  await expect(page.locator(".stock-timeline > li")).toHaveCount(1);
  await page.goto("/catalogue");
  await expect(page.locator(".lot-card")).toHaveCount(5);
  await page.goto("/catalogue/LOT-005");
  await expect(page.locator(".detail-facts")).toContainText("580 kg");
  await page.goto("/mes-lots");
  const own = page.locator(".own-lot").filter({ hasText: "LOT-005" });
  await expect(own).toContainText("600 kg déclarés");
  await expect(own).toContainText("580 kg vérifiés");
  await page.goto("/");
  await expect(page.locator(".stats-grid")).toContainText(/2[\s\u202f\u00a0]080/);
});

test("perte et correction : réservations conservées et décimales en kg", async ({ page }) => {
  await page.goto("/agent/lots/LOT-001");
  await page.getByRole("button", { name: "Déclarer une perte", exact: true }).click();
  await prepare(page, "100", "Produits abîmés constatés pendant le contrôle");
  await confirm(page);
  await expect(page.locator(".agent-stock-grid")).toContainText(/1[\s\u202f\u00a0]900/);
  await page.getByRole("button", { name: "Corriger l’inventaire", exact: true }).click();
  await prepare(page, "1800,001", "Nouvel inventaire avec pesée de précision");
  await confirm(page);
  await expect(page.locator(".stock-timeline > li")).toHaveCount(2);
  await page.goto("/catalogue/LOT-001");
  await expect(page.locator(".detail-facts")).toContainText(/1[\s\u202f\u00a0]300,001 kg/);
  await expect(page.locator(".detail-facts")).toContainText("500 kg");
});

test("quantités invalides : surperte, réservations et correction sans variation refusées", async ({
  page,
}) => {
  await page.goto("/agent/lots/LOT-001");
  await page.getByRole("button", { name: "Déclarer une perte", exact: true }).click();
  await prepare(page, "2100");
  await expect(
    page.getByRole("alert").filter({ hasText: "dépasser le stock physique" }),
  ).toBeVisible();
  await prepare(page, "1600");
  await expect(
    page.getByRole("alert").filter({ hasText: "inférieur aux réservations" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Corriger l’inventaire", exact: true }).click();
  await prepare(page, "2000");
  await expect(
    page.getByRole("alert").filter({ hasText: "Aucune correction n’est nécessaire" }),
  ).toBeVisible();
  await prepare(page, "12,3456");
  await expect(page.getByRole("alert").filter({ hasText: "au plus 3 décimales" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmer la simulation", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".stock-timeline > li")).toHaveCount(0);
});

test("deux onglets : une confirmation périmée ne remplace pas une nouvelle quantité", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await page.goto("/agent/lots/LOT-001");
  await other.goto("/agent/lots/LOT-001");
  await prepare(page, "1800", "Inventaire du premier contrôle");
  await prepare(other, "1700", "Inventaire préparé dans le deuxième onglet");
  await confirm(page);
  await other.getByRole("button", { name: "Confirmer la simulation", exact: true }).click();
  await expect(other.getByRole("alert").filter({ hasText: "Ce lot a été modifié" })).toBeVisible();
  await other.reload();
  await expect(other.locator(".agent-stock-grid")).toContainText(/1[\s\u202f\u00a0]800/);
  await expect(other.locator(".stock-timeline > li")).toHaveCount(1);
});

test("échec d’écriture du journal : aucun mouvement partiel ni faux succès", async ({ page }) => {
  await page.goto("/agent/lots/LOT-001");
  await prepare(page, "1800");
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === "events")
        throw new DOMException("Stockage de test plein", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await page.getByRole("button", { name: "Confirmer la simulation", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "n’a pas été enregistrée" }),
  ).toBeVisible();
  await expect(
    page.getByText("Simulation enregistrée sur cet appareil", { exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".agent-stock-grid")).toContainText(/2[\s\u202f\u00a0]000/);
  await expect(page.locator(".stock-timeline > li")).toHaveCount(0);
});

test("hors connexion : simulation conservée après rechargement en ligne", async ({
  page,
  context,
}) => {
  await page.goto("/agent/lots/LOT-005");
  await expect(page.locator("#stock-quantity")).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByRole("status")).toContainText("Les simulations restent sur cet appareil");
  await prepare(page, "590", "Contrôle terrain enregistré sans réseau");
  await confirm(page);
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator(".agent-stock-grid")).toContainText("590");
  await expect(page.locator(".stock-timeline > li")).toHaveCount(1);
});

test("écrans agent : mobile, 320 px et captures", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of ["/agent", "/agent/lots", "/agent/lots/LOT-005", "/agent/historique"]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(
      page.getByText("Chargement de la simulation locale…", { exact: true }),
    ).toHaveCount(0);
    await page.screenshot({
      path: testInfo.outputPath(`${route.replaceAll("/", "-")}.png`),
      fullPage: true,
    });
    await page.setViewportSize({ width: 320, height: 740 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
    await expect(
      page.getByRole("navigation", { name: "Navigation principale mobile", exact: true }),
    ).toBeVisible();
    await page.setViewportSize(testInfo.project.use.viewport!);
  }
  expect(errors).toEqual([]);
});

test("réinitialisation confirmée : stocks restaurés, brouillons producteur conservés", async ({
  page,
}) => {
  await page.goto("/lots/nouveau");
  await page.getByLabel("Quantité", { exact: true }).fill("2");
  await page.getByLabel("Prix souhaité par kg", { exact: false }).fill("350");
  await page.getByLabel("Localité", { exact: true }).fill("Mboro");
  await page.getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
  await expect(
    page.getByText("Brouillon enregistré sur cet appareil", { exact: true }),
  ).toBeVisible();
  await page.goto("/agent/lots/LOT-001");
  await prepare(page, "1800");
  await confirm(page);
  await page.goto("/agent/historique");
  await expect(page.locator(".stock-timeline > li")).toHaveCount(1);
  await page.getByRole("button", { name: "Réinitialiser la simulation", exact: true }).click();
  await page.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(page.locator(".stock-timeline > li")).toHaveCount(1);
  await page.getByRole("button", { name: "Réinitialiser la simulation", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réinitialisation", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Aucune opération locale", exact: true }),
  ).toBeVisible();
  await page.goto("/catalogue/LOT-001");
  await expect(page.locator(".detail-facts")).toContainText(/2[\s\u202f\u00a0]000 kg/);
  await page.goto("/mes-lots");
  await expect(page.locator(".draft-card")).toHaveCount(1);
});
