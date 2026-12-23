import { expect, test } from "@playwright/test";

test("connexion : erreurs accessibles et affichage du mot de passe", async ({ page }) => {
  await page.goto("/connexion");
  await expect(page.getByRole("heading", { name: "Heureux de vous retrouver." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Navigation principale/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page.getByLabel("Numéro de téléphone", { exact: true })).toBeFocused();
  await expect(page.getByText("Saisissez votre mot de passe.")).toBeVisible();
  await expect(page.getByLabel("Numéro de téléphone", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.getByLabel("Numéro de téléphone", { exact: true }).fill("77 123 45 67");
  await page.getByLabel("Mot de passe", { exact: true }).fill("ExempleDeTest!2026");
  await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveAttribute(
    "type",
    "password",
  );
  await page.getByRole("button", { name: "Afficher : mot de passe", exact: true }).click();
  await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Masquer : mot de passe", exact: true }).click();
  await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveAttribute(
    "type",
    "password",
  );
});

test("connexion valide : numéro local ou international, aucun faux accès ni stockage de secret", async ({
  page,
  context,
}) => {
  const authRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/v1/auth/")) authRequests.push(request.url());
  });
  await page.goto("/connexion");
  for (const phone of ["77 123 45 67", "+221 77 123 45 67", "00221 77 123 45 67"]) {
    await page.getByLabel("Numéro de téléphone", { exact: true }).fill(phone);
    await page.getByLabel("Mot de passe", { exact: true }).fill("ExempleDeTest!2026");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("aucune session n’a été ouverte");
    await expect(page).toHaveURL(/\/connexion$/);
    await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveValue("");
  }
  expect(authRequests).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length })),
  ).toEqual({ local: 0, session: 0 });
  await page.reload();
  await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveValue("");
});

test("inscription : trois profils publics, retour et conservation des informations", async ({
  page,
}) => {
  await page.goto("/inscription");
  await expect(page.getByRole("radio")).toHaveCount(3);
  await expect(page.getByRole("radio", { name: /Producteur/ })).toBeChecked();
  await page.getByRole("radio", { name: /Acheteur particulier/ }).check();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Faisons connaissance." })).toBeFocused();
  await expect(page.getByText("Acheteur particulier", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Nom de la structure", { exact: true })).toHaveCount(0);
  await page.getByLabel("Nom complet", { exact: true }).fill("Fatou Ndiaye");
  await page.getByRole("button", { name: "Modifier", exact: true }).click();
  await expect(page.getByRole("radio", { name: /Acheteur particulier/ })).toBeChecked();
  await page.getByRole("radio", { name: /Acheteur professionnel/ }).check();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByLabel("Nom complet", { exact: true })).toHaveValue("Fatou Ndiaye");
  await expect(page.getByLabel("Nom de la structure", { exact: true })).toBeVisible();
});

test("inscription professionnelle : champs requis, confirmation et compte non créé sans API", async ({
  page,
}) => {
  await page.goto("/inscription");
  await page.getByRole("radio", { name: /Acheteur professionnel/ }).check();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(page.getByLabel("Nom complet", { exact: true })).toBeFocused();
  await expect(page.getByText("Saisissez le nom de votre structure.")).toBeVisible();
  await page.getByLabel("Nom complet", { exact: true }).fill("Fatou Ndiaye");
  await page.getByLabel("Nom de la structure", { exact: true }).fill("Structure de démonstration");
  await page.getByLabel("Numéro de téléphone", { exact: true }).fill("+221 77 123 45 67");
  await page.getByLabel("Mot de passe", { exact: true }).fill("ExempleDeTest!2026");
  await page.getByLabel("Confirmer le mot de passe", { exact: true }).fill("UnAutreExemple!2026");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(page.getByText("Les deux mots de passe doivent être identiques.")).toBeVisible();
  await expect(page.getByLabel("Confirmer le mot de passe", { exact: true })).toBeFocused();
  await page.getByLabel("Confirmer le mot de passe", { exact: true }).fill("ExempleDeTest!2026");
  await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Aucun compte n’a été créé");
  await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Confirmer le mot de passe", { exact: true })).toHaveValue("");
  await expect(page).toHaveURL(/\/inscription$/);
});

test("récupération : numéro invalide refusé, aucun faux SMS", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("link", { name: "Mot de passe oublié ?", exact: true }).click();
  await expect(page).toHaveURL(/\/mot-de-passe-oublie$/);
  await page.getByLabel("Numéro de téléphone", { exact: true }).fill("abc771234567");
  await page.getByRole("button", { name: "Demander la récupération" }).click();
  await expect(page.getByLabel("Numéro de téléphone", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.getByLabel("Numéro de téléphone", { exact: true }).fill("77 123 45 67");
  await page.getByRole("button", { name: "Demander la récupération" }).click();
  await expect(page.getByRole("status")).toContainText("Aucun SMS ni message n’a été envoyé");
  await page.getByRole("link", { name: "Retour à la connexion" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
});

test("écrans d’accès : responsive à 320 px, captures et navigation depuis le profil", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/profil");
  await page.getByRole("link", { name: "Se connecter", exact: true }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  for (const route of ["/connexion", "/inscription", "/mot-de-passe-oublie"]) {
    await page.goto(route);
    await page.evaluate(() =>
      Promise.all(
        Array.from(document.images)
          .filter((img) => img.getBoundingClientRect().width > 0)
          .map((img) => img.decode().catch(() => undefined)),
      ),
    );
    await expect(page.locator("main h1")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${route.slice(1)}.png`), fullPage: true });
    await page.setViewportSize({ width: 320, height: 740 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
    if (route === "/inscription") {
      await page.getByRole("radio", { name: /Acheteur professionnel/ }).check();
      await page.getByRole("button", { name: "Continuer", exact: true }).click();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
        .toBe(true);
      await expect(page.getByLabel("Nom de la structure", { exact: true })).toBeVisible();
      await page.setViewportSize(testInfo.project.use.viewport!);
      await page.screenshot({
        path: testInfo.outputPath("inscription-informations.png"),
        fullPage: true,
      });
    }
    await page.setViewportSize(testInfo.project.use.viewport!);
  }
  expect(errors).toEqual([]);
});

test("accès hors réseau explicite et formulaires exclus du cache PWA", async ({
  page,
  context,
}) => {
  await page.goto("/connexion");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.getByLabel("Numéro de téléphone", { exact: true }).fill("77 123 45 67");
  await page.getByLabel("Mot de passe", { exact: true }).fill("ExempleDeTest!2026");
  await context.setOffline(true);
  await expect(page.getByRole("status")).toContainText("L’accès au compte nécessite Internet");
  const requests = await page.evaluate(async () => {
    const keys = await caches.keys();
    return (
      await Promise.all(
        keys.map(async (key) =>
          (await (await caches.open(key)).keys()).map((request) => new URL(request.url).pathname),
        ),
      )
    ).flat();
  });
  expect(
    requests.some((path) => ["/connexion", "/inscription", "/mot-de-passe-oublie"].includes(path)),
  ).toBe(false);
  await context.setOffline(false);
});
