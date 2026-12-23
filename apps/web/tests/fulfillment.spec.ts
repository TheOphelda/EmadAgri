import { expect, test, type Page } from "@playwright/test";

async function ready(page: Page, delivery = false, quantity = "500") {
  await page.goto(`/commandes/nouvelle?lot=LOT-001&quantite=${quantity}`);
  if (delivery) {
    await page.getByRole("radio", { name: /Demander une livraison/ }).check();
    await page
      .getByLabel("Lieu de livraison souhaité", { exact: true })
      .fill("Dakar, marché de démonstration");
  }
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer la réservation", exact: true }).click();
  await expect(page).toHaveURL(/\/commandes\/[a-f0-9-]{36}$/);
  const id = page.url().split("/").at(-1)!;
  await page.goto(`/producteur/commandes/${id}`);
  for (const [start, end, status] of [
    ["Confirmer la commande", "Oui, confirmer la commande", "Confirmée"],
    ["Démarrer la préparation", "Oui, démarrer la préparation", "En préparation"],
    ["Marquer comme prête", "Oui, la commande est prête", "Prête"],
  ]) {
    await page.getByRole("button", { name: start, exact: true }).click();
    await page.getByRole("button", { name: end, exact: true }).click();
    await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(status);
  }
  return id;
}
async function stock(page: Page) {
  return page.evaluate(
    async () =>
      new Promise<{ physical: number; reserved: number; exits: number }>((resolve, reject) => {
        const request = indexedDB.open("emad-agri-stock-demo-v1");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction(["lots", "events"], "readonly");
          const lot = tx.objectStore("lots").get("LOT-001");
          const events = tx.objectStore("events").getAll();
          tx.oncomplete = () => {
            db.close();
            resolve({
              physical: lot.result.verifiedKg,
              reserved: lot.result.reservedKg,
              exits: events.result.filter((event: { kind: string }) => event.kind === "order_out")
                .length,
            });
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
}
async function handover(page: Page) {
  await page.getByRole("button", { name: "Enregistrer le retrait", exact: true }).click();
  await page.getByLabel("Lieu de remise", { exact: true }).fill("Magasin de démonstration à Potou");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer la remise", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "Remise à confirmer",
  );
}
async function propose(page: Page, cost = "2500", modify = false) {
  await page
    .getByRole("button", {
      name: modify ? "Modifier l’organisation" : "Proposer une livraison",
      exact: true,
    })
    .click();
  await page.getByLabel("Frais de livraison (FCFA)", { exact: true }).fill(cost);
  await page.getByRole("button", { name: "Soumettre la proposition", exact: true }).click();
  await expect(page.locator(".fulfillment-panel")).toContainText(
    "L’accord de l’acheteur est attendu",
  );
}
async function approve(page: Page, id: string) {
  await page.goto(`/commandes/${id}`);
  await page.getByRole("button", { name: "Examiner la proposition", exact: true }).click();
  await page.getByRole("button", { name: "Confirmer mon accord", exact: true }).click();
  await expect(page.locator(".fulfillment-panel")).toContainText(
    "Vous avez accepté la proposition",
  );
}

test("retrait puis réception : sortie unique et filtres partagés", async ({ page, context }) => {
  const id = await ready(page);
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await expect(
    buyer.getByRole("button", { name: "Confirmer la réception", exact: true }),
  ).toHaveCount(0);
  await handover(page);
  expect(await stock(page)).toEqual({ physical: 1500, reserved: 500, exits: 1 });
  await buyer.getByRole("button", { name: "Confirmer la réception", exact: true }).click();
  await buyer.getByRole("button", { name: "Confirmer ma réception", exact: true }).click();
  await expect(buyer.locator(".fulfillment-panel [role=alert]")).toContainText(
    "Confirmez avoir reçu",
  );
  await buyer.getByRole("checkbox").check();
  await buyer.getByRole("button", { name: "Confirmer ma réception", exact: true }).click();
  await expect(buyer.locator(".buyer-order-heading .buyer-status")).toHaveText("Retirée");
  await buyer.reload();
  expect(await stock(buyer)).toEqual({ physical: 1500, reserved: 500, exits: 1 });
  await expect(
    buyer.getByRole("button", { name: "Confirmer la réception", exact: true }),
  ).toHaveCount(0);
  await buyer.goto("/commandes");
  await buyer.getByRole("button", { name: "Reçues", exact: true }).click();
  await expect(buyer.locator(".buyer-order-row")).toHaveCount(1);
  await buyer.getByRole("button", { name: "En cours", exact: true }).click();
  await expect(buyer.locator(".buyer-order-row")).toHaveCount(0);
});

test("livraison : frais explicites, accord, départ et réception distincts", async ({
  page,
  context,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const id = await ready(page, true);
  await page.getByRole("button", { name: "Proposer une livraison", exact: true }).click();
  await page.getByRole("button", { name: "Soumettre la proposition", exact: true }).click();
  await expect(page.locator(".fulfillment-panel [role=alert]")).toContainText("Indiquez les frais");
  await page.getByLabel("Frais de livraison (FCFA)", { exact: true }).fill("2500");
  await page.screenshot({ path: info.outputPath("proposition-livraison.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize(info.project.use.viewport!);
  await page.getByRole("button", { name: "Soumettre la proposition", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Enregistrer le départ", exact: true }),
  ).toHaveCount(0);
  const buyer = await context.newPage();
  await approve(buyer, id);
  await expect(
    page.getByRole("button", { name: "Enregistrer le départ", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".fulfillment-result")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("livraison-acceptee.png"), fullPage: true });
  await page.getByRole("button", { name: "Enregistrer le départ", exact: true }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer le départ", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "En livraison",
  );
  expect(await stock(page)).toEqual({ physical: 1500, reserved: 500, exits: 1 });
  await buyer.getByRole("button", { name: "Confirmer la réception", exact: true }).click();
  await buyer.getByRole("checkbox").check();
  await buyer.getByRole("button", { name: "Confirmer ma réception", exact: true }).click();
  await expect(buyer.locator(".buyer-order-heading .buyer-status")).toHaveText("Livrée");
  await expect(buyer.locator(".buyer-summary")).toContainText(/177[\s\u202f\u00a0]500 FCFA/);
  await buyer.screenshot({ path: info.outputPath("reception-acheteur.png"), fullPage: true });
  await buyer.setViewportSize({ width: 320, height: 740 });
  expect(await buyer.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await stock(buyer)).toEqual({ physical: 1500, reserved: 500, exits: 1 });
  expect(errors).toEqual([]);
});

test("nouvelle proposition : accord précédent révoqué et acceptation périmée refusée", async ({
  page,
  context,
}) => {
  const id = await ready(page, true);
  await propose(page);
  const buyer = await context.newPage();
  await approve(buyer, id);
  await propose(page, "3000", true);
  await buyer.getByRole("button", { name: "Examiner la proposition", exact: true }).click();
  await page.getByRole("button", { name: "Modifier la proposition", exact: true }).click();
  await page.getByLabel("Frais de livraison (FCFA)", { exact: true }).fill("3500");
  await page.getByRole("button", { name: "Soumettre la proposition", exact: true }).click();
  await expect(page.locator(".fulfillment-facts")).toContainText(/3[\s\u202f\u00a0]500/);
  await buyer.getByRole("button", { name: "Confirmer mon accord", exact: true }).click();
  await expect(buyer.locator(".fulfillment-panel [role=alert]")).toContainText(
    "Cette commande a évolué",
  );
  await expect(
    page.getByRole("button", { name: "Enregistrer le départ", exact: true }),
  ).toHaveCount(0);
  expect(await stock(page)).toEqual({ physical: 2000, reserved: 1000, exits: 0 });
});

test("demande de modification bloque le départ et livraison offerte explicite", async ({
  page,
  context,
}) => {
  const id = await ready(page, true);
  await propose(page, "0");
  const buyer = await context.newPage();
  await approve(buyer, id);
  await buyer.getByRole("button", { name: "Demander une modification", exact: true }).click();
  await buyer
    .getByLabel("Modification souhaitée", { exact: true })
    .fill("Reporter le départ à demain matin");
  await buyer.getByRole("button", { name: "Envoyer la demande en démo", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Revoir la proposition", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Enregistrer le départ", exact: true }),
  ).toHaveCount(0);
  expect(await stock(page)).toEqual({ physical: 2000, reserved: 1000, exits: 0 });
});

test("remises concurrentes et quantités au gramme : aucune double sortie", async ({
  page,
  context,
}) => {
  const id = await ready(page, false, "50.001");
  const other = await context.newPage();
  await other.goto(`/producteur/commandes/${id}`);
  await other.getByRole("button", { name: "Enregistrer le retrait", exact: true }).click();
  await other.getByLabel("Lieu de remise", { exact: true }).fill("Magasin de démonstration");
  await other.getByRole("checkbox").check();
  await handover(page);
  await other.getByRole("button", { name: "Confirmer la remise", exact: true }).click();
  await expect(other.locator(".fulfillment-panel [role=alert]")).toContainText(
    "Cette commande a évolué",
  );
  expect(await stock(page)).toEqual({ physical: 1949.999, reserved: 500, exits: 1 });
});

test("échec du journal : transaction annulée et action désactivée hors connexion", async ({
  page,
  context,
}) => {
  await ready(page);
  await page.getByRole("button", { name: "Enregistrer le retrait", exact: true }).click();
  await page.getByLabel("Lieu de remise", { exact: true }).fill("Magasin de démonstration");
  await page.getByRole("checkbox").check();
  await context.setOffline(true);
  await expect(
    page.getByRole("button", { name: "Confirmer la remise", exact: true }),
  ).toBeDisabled();
  await context.setOffline(false);
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === "events")
        throw new DOMException("Stockage indisponible", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await page.getByRole("button", { name: "Confirmer la remise", exact: true }).click();
  await expect(page.locator(".fulfillment-panel [role=alert]")).toContainText(
    "Cette étape n’a pas été enregistrée",
  );
  expect(await stock(page)).toEqual({ physical: 2000, reserved: 1000, exits: 0 });
  await page.reload();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText("Prête");
});
