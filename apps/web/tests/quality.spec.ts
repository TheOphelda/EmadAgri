import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function accessible(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.map(({ id, nodes }) => ({
      id,
      elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    })),
  ).toEqual([]);
}

async function fits(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true);
}

const routes = [
  "/",
  "/acheteur",
  "/catalogue",
  "/catalogue/LOT-001",
  "/commandes/nouvelle?lot=LOT-001&quantite=50",
  "/commandes",
  "/commandes/paiements",
  "/producteur/commandes",
  "/producteur/commandes/paiements",
  "/mes-lots",
  "/lots/nouveau",
  "/profil",
  "/profil/parametres",
  "/acheteur/profil",
  "/acheteur/profil/parametres",
  "/notifications",
  "/acheteur/notifications",
  "/agent",
  "/agent/lots",
  "/agent/lots/LOT-001",
  "/agent/lots/LOT-005",
  "/agent/historique",
  "/connexion",
  "/inscription",
  "/mot-de-passe-oublie",
  "/hors-connexion",
  "/page-inexistante",
];

for (const route of routes) {
  test(`qualité visuelle et accessibilité : ${route}`, async ({ page }, info) => {
    const errors: string[] = [];
    const storyRequests: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      if (request.resourceType() === "image" && request.url().includes("producteur.webp")) {
        storyRequests.push(request.url());
      }
    });
    const response = await page.goto(route);
    expect(response?.status()).toBe(route === "/page-inexistante" ? 404 : 200);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator(".loading-panel")).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    await accessible(page);
    if (["/connexion", "/inscription", "/mot-de-passe-oublie"].includes(route)) {
      if (info.project.name === "mobile") {
        expect(storyRequests).toEqual([]);
      } else {
        await expect
          .poll(() =>
            page
              .locator(".auth-story-image img")
              .evaluate((image) => (image as HTMLImageElement).naturalWidth),
          )
          .toBeGreaterThan(0);
      }
    }
    await fits(page);
    const smallFields = await page.locator("input, textarea, select").evaluateAll((fields) =>
      fields
        .filter((field) => {
          const type = field.getAttribute("type");
          return (
            !["checkbox", "radio", "hidden"].includes(type ?? "") &&
            field.getBoundingClientRect().height > 0 &&
            parseFloat(getComputedStyle(field).fontSize) < 16
          );
        })
        .map((field) => field.outerHTML),
    );
    expect(smallFields).toEqual([]);
    const nav = page.getByRole("navigation", {
      name:
        info.project.name === "mobile"
          ? "Navigation principale mobile"
          : "Navigation principale ordinateur",
      exact: true,
    });
    if (
      ![
        "/connexion",
        "/inscription",
        "/mot-de-passe-oublie",
        "/hors-connexion",
        "/page-inexistante",
      ].includes(route) &&
      !route.startsWith("/commandes/nouvelle")
    ) {
      await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    }
    if (["/", "/acheteur", "/catalogue", "/profil", "/agent", "/connexion"].includes(route)) {
      await page.evaluate(() =>
        Promise.all(
          [...document.images]
            .filter((image) => image.getBoundingClientRect().width > 0)
            .map((image) => image.decode().catch(() => undefined)),
        ),
      );
      await page.screenshot({ path: info.outputPath("ecran.png"), fullPage: true });
    }
    await page.setViewportSize({ width: 320, height: 740 });
    await fits(page);
    expect(errors).toEqual([]);
  });
}

test("navigation au clavier : aucun lien invisible ni contrôle masqué par la barre mobile", async ({
  page,
}) => {
  await page.goto("/profil/parametres");
  await expect(page.getByRole("button", { name: "Enregistrer les préférences" })).toBeVisible();
  for (let index = 0; index < 28; index++) {
    await page.keyboard.press("Tab");
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const nav = document.querySelector(".bottom-nav");
      const navVisible = nav && getComputedStyle(nav).display !== "none";
      return {
        label: element.getAttribute("aria-label") ?? element.textContent?.trim(),
        visible:
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== "hidden" &&
          style.opacity !== "0",
        top: rect.top,
        bottom: rect.bottom,
        limit:
          navVisible && !element.closest(".bottom-nav")
            ? nav.getBoundingClientRect().top
            : innerHeight,
      };
    });
    if (focused) {
      expect(focused.visible, focused.label ?? "").toBe(true);
      expect(focused.top, focused.label ?? "").toBeGreaterThanOrEqual(-1);
      expect(focused.bottom, focused.label ?? "").toBeLessThanOrEqual(focused.limit + 1);
    }
  }
});

test("quantité : les boutons respectent le minimum après une saisie libre", async ({ page }) => {
  await page.goto("/catalogue/LOT-001");
  const quantity = page.getByLabel("Quantité souhaitée", { exact: true });
  await quantity.fill("75");
  await page.getByRole("button", { name: "Diminuer la quantité" }).click();
  await expect(quantity).toHaveValue("50");
  await expect(page.getByRole("button", { name: "Diminuer la quantité" })).toBeDisabled();
  await quantity.fill("75,5");
  await page.getByRole("button", { name: "Diminuer la quantité" }).click();
  await expect(quantity).toHaveValue("50");
  await page.getByRole("button", { name: "Augmenter la quantité" }).click();
  await expect(quantity).toHaveValue("100");
});

test("formats intermédiaires : petits mobiles, tablettes et ordinateur compact", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const route of [
    "/",
    "/acheteur",
    "/catalogue",
    "/catalogue/LOT-001",
    "/lots/nouveau",
    "/profil",
    "/agent",
    "/inscription",
  ]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    for (const width of [360, 430, 768, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await fits(page);
    }
  }
});

test("brouillons partagés entre onglets : création, modification et suppression sans rechargement", async ({
  page,
  context,
}) => {
  await page.goto("/mes-lots");
  await expect(page.getByRole("heading", { name: "Aucun brouillon pour le moment" })).toBeVisible();
  const editor = await context.newPage();
  await editor.goto("/lots/nouveau");
  await editor.getByLabel("Quantité", { exact: true }).fill("250");
  await editor.getByLabel("Prix souhaité par kg", { exact: false }).fill("350");
  await editor.getByLabel("Localité", { exact: true }).fill("Mboro");
  await editor.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  const draft = page.locator(".draft-card");
  await expect(draft).toHaveCount(1);
  await expect(draft).toContainText("250 kg");
  await editor.getByLabel("Quantité", { exact: true }).fill("300");
  await editor.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(draft).toContainText("300 kg");
  await editor.getByRole("link", { name: "Voir mes brouillons" }).click();
  await editor.getByRole("button", { name: "Supprimer le brouillon de Oignons" }).click();
  await editor.getByRole("button", { name: "Confirmer", exact: true }).click();
  await expect(draft).toHaveCount(0);
  await expect(editor.locator("#drafts-title")).toBeFocused();
});

test("écrans remplis : récapitulatif, confirmation producteur, versement et notification", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await page.goto("/commandes/nouvelle?lot=LOT-001&quantite=500");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await accessible(page);
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  const id = page.url().split("/").at(-1)!;
  await accessible(page);
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await accessible(page);
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "Confirmée",
  );
  await page.goto(`/commandes/${id}`);
  await page.getByRole("button", { name: "Déclarer un versement", exact: true }).click();
  await accessible(page);
  await page.screenshot({ path: info.outputPath("versement.png"), fullPage: true });
  await page.goto("/acheteur/notifications");
  await expect(page.locator(".notification-item")).toHaveCount(1);
  await accessible(page);
  await page.goto("/profil");
  await page.getByRole("button", { name: "Modifier mon profil" }).click();
  await accessible(page);
  for (const width of [320, 360, 430, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    await fits(page);
  }
});
