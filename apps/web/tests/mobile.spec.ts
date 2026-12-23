import { expect, test } from "@playwright/test";

test("accueil et navigation adaptés, sans débordement", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bonjour, Moussa" })).toBeVisible();
  await expect(page.getByText("Données fictives · aucune transaction réelle")).toBeVisible();
  await expect(page.getByRole("link", { name: "Déclarer un lot", exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.evaluate(() =>
    Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined))),
  );
  await page.screenshot({ path: testInfo.outputPath("accueil.png"), fullPage: true });
  await page.getByRole("link", { name: /Explorer le marché/ }).click();
  await expect(page.getByRole("heading", { name: "Le marché local", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("catalogue : recherche, région, état vide et exclusion des lots non vérifiés", async ({
  page,
}) => {
  await page.goto("/catalogue");
  await expect(page.getByRole("status")).toContainText("4 lots disponibles");
  await page.getByRole("button", { name: "Tomates", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("1 lot disponible");
  await expect(page.locator(".lot-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Filtrer par région" }).click();
  await page.getByLabel("Région", { exact: true }).selectOption("Thiès");
  await expect(page.getByRole("heading", { name: "Aucun lot trouvé" })).toBeVisible();
  await page.getByRole("button", { name: "Réinitialiser les filtres" }).click();
  await page.getByRole("searchbox").fill("gandon");
  await expect(page.locator(".lot-card")).toHaveCount(1);
  await expect(page.locator(".lot-card")).toContainText("Tomates");
});

test("fiche : disponibilité nette et préparation de commande sans réservation immédiate", async ({
  page,
}) => {
  await page.goto("/catalogue/LOT-001");
  await expect(page.getByRole("heading", { name: "Oignons", exact: true })).toBeVisible();
  await expect(page.locator(".detail-facts")).toContainText(/1[\s\u202f\u00a0]500 kg/);
  await expect(page.locator(".detail-facts")).toContainText(/2[\s\u202f\u00a0]000 kg/);
  await expect(page.getByRole("button", { name: "Commander ce lot", exact: true })).toBeVisible();
  await expect(page.getByLabel("Quantité souhaitée", { exact: true })).toHaveValue("50");
  await page.goto("/catalogue/LOT-005");
  await expect(page.getByRole("heading", { name: "Ce contenu est introuvable" })).toBeVisible();
});

test("brouillon 2 tonnes : conservation après rechargement, édition hors connexion et suppression", async ({
  page,
  context,
}) => {
  await page.goto("/lots/nouveau");
  await page.getByLabel("Quantité", { exact: true }).fill("2");
  await page.getByLabel("Unité", { exact: true }).selectOption("t");
  await page.getByLabel("Prix souhaité par kg", { exact: false }).fill("350");
  await page.getByLabel("Localité", { exact: true }).fill("Mboro");
  await expect(page.getByText(/Soit 2[\s\u202f\u00a0]000 kg déclarés/)).toBeVisible();
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(page.getByRole("status")).toContainText("Brouillon enregistré sur cet appareil");
  await page.getByRole("link", { name: "Voir mes brouillons" }).click();
  await expect(page).toHaveURL(/\/mes-lots$/);
  await expect(page.getByRole("heading", { name: "Mes lots", exact: true })).toBeVisible();
  await page.reload();
  const draft = page.locator(".draft-card");
  await expect(draft).toHaveCount(1);
  await expect(draft).toContainText(/2[\s\u202f\u00a0]000 kg/);
  await draft.getByRole("link", { name: "Reprendre" }).click();
  await expect(page.getByLabel("Quantité", { exact: true })).toHaveValue("2");
  await context.setOffline(true);
  await expect(page.getByRole("status")).toContainText("Hors connexion");
  await page.getByLabel("Quantité", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(page.getByText("Brouillon enregistré sur cet appareil")).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("link", { name: "Voir mes brouillons" }).click();
  await expect(draft).toContainText(/3[\s\u202f\u00a0]000 kg/);
  await draft.getByRole("button", { name: "Supprimer le brouillon de Oignons" }).click();
  await draft.getByRole("button", { name: "Confirmer", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Aucun brouillon pour le moment" })).toBeVisible();
});

test("formulaire : quantité négative refusée et stockage indisponible signalé", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new Error("Stockage indisponible");
      },
    });
  });
  await page.goto("/lots/nouveau");
  await page.getByLabel("Quantité", { exact: true }).fill("-2");
  await page.getByLabel("Prix souhaité par kg", { exact: false }).fill("350");
  await page.getByLabel("Localité", { exact: true }).fill("Mboro");
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  expect(
    await page
      .getByLabel("Quantité", { exact: true })
      .evaluate((element) => (element as HTMLInputElement).validity.rangeUnderflow),
  ).toBe(true);
  await expect(page.getByText("Brouillon enregistré sur cet appareil")).toHaveCount(0);
  await page.getByLabel("Quantité", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Le brouillon n’a pas été enregistré" }),
  ).toBeVisible();
});

test("PWA : manifeste et exclusion des API du cache", async ({ page, request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({
    name: "EMAD AGRI",
    display: "standalone",
    theme_color: "#006B6C",
  });
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await page.evaluate(() => fetch("/api/test-no-cache"));
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const requests = await Promise.all(
      keys.map(async (key) => (await (await caches.open(key)).keys()).map((req) => req.url)),
    );
    return requests.flat();
  });
  expect(cached.some((url) => url.includes("/api/"))).toBe(false);
});

test("écrans principaux lisibles à 320 px et au format du projet", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of ["/catalogue", "/lots/nouveau", "/mes-lots", "/profil"]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
    await page.evaluate(() =>
      Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined))),
    );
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

test("PWA : formulaire déjà visité rechargé sans réseau", async ({ page, context }) => {
  await page.goto("/lots/nouveau");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await page.getByLabel("Quantité", { exact: true }).fill("1");
  await page.getByLabel("Prix souhaité par kg", { exact: false }).fill("350");
  await page.getByLabel("Localité", { exact: true }).fill("Mboro");
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Déclarer un lot", exact: true })).toBeVisible();
  await page.getByLabel("Quantité", { exact: true }).fill("2");
  await page.getByLabel("Prix souhaité par kg", { exact: false }).fill("350");
  await page.getByLabel("Localité", { exact: true }).fill("Mboro");
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(page.getByText("Brouillon enregistré sur cet appareil")).toBeVisible();
  await context.setOffline(false);
});
