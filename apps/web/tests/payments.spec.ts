import { expect, test, type Page } from "@playwright/test";

async function confirmed(page: Page, delivery = false, lot = "LOT-001") {
  await page.goto(`/commandes/nouvelle?lot=${lot}&quantite=500`);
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
  if (lot !== "LOT-001") return id;
  await page.goto(`/producteur/commandes/${id}`);
  await page.getByRole("button", { name: "Confirmer la commande", exact: true }).click();
  await page.getByRole("button", { name: "Oui, confirmer la commande", exact: true }).click();
  await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(
    "Confirmée",
  );
  return id;
}
const panel = (page: Page) => page.locator(".payment-panel");
async function openPayment(page: Page, producer = false, amount = "25000") {
  await panel(page)
    .getByRole("button", {
      name: producer ? "Enregistrer un encaissement" : "Déclarer un versement",
      exact: true,
    })
    .click();
  await panel(page).getByLabel("Montant du versement (FCFA)", { exact: true }).fill(amount);
  await panel(page).getByRole("checkbox").check();
}
async function submitPayment(page: Page, producer = false) {
  await panel(page)
    .getByRole("button", {
      name: producer ? "Confirmer la saisie" : "Enregistrer ma déclaration",
      exact: true,
    })
    .click();
  await expect(panel(page).locator("form")).toHaveCount(0);
}
async function snapshot(page: Page, id: string) {
  return page.evaluate(
    async (id) =>
      new Promise<{
        payments: { status: string; amountXof: number }[];
        physical: number;
        reserved: number;
        exits: number;
        stage: string;
        version: number;
      }>((resolve, reject) => {
        const request = indexedDB.open("emad-agri-stock-demo-v1");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction(["orders", "lots", "events"], "readonly");
          const order = tx.objectStore("orders").get(id),
            lot = tx.objectStore("lots").get("LOT-001"),
            events = tx.objectStore("events").getAll();
          tx.oncomplete = () => {
            db.close();
            resolve({
              payments: order.result.payments ?? [],
              physical: lot.result.verifiedKg,
              reserved: lot.result.reservedKg,
              exits: events.result.length,
              stage: order.result.status,
              version: order.result.version,
            });
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    id,
  );
}
async function prepareReady(page: Page) {
  for (const [start, end, status] of [
    ["Démarrer la préparation", "Oui, démarrer la préparation", "En préparation"],
    ["Marquer comme prête", "Oui, la commande est prête", "Prête"],
  ]) {
    await page.getByRole("button", { name: start, exact: true }).click();
    await page.getByRole("button", { name: end, exact: true }).click();
    await expect(page.locator(".producer-order-detail-heading .buyer-status")).toHaveText(status);
  }
}

test("acompte déclaré, confirmé puis solde : historique partagé sans mouvement de stock", async ({
  page,
  context,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const id = await confirmed(page);
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await openPayment(buyer);
  await panel(buyer).getByLabel("Mode de paiement", { exact: true }).selectOption("wave");
  await panel(buyer)
    .getByRole("button", { name: "Enregistrer ma déclaration", exact: true })
    .click();
  await expect(panel(buyer).getByRole("alert")).toContainText("référence de transaction");
  await panel(buyer).getByLabel("Référence du versement", { exact: true }).fill("WAVE-DEMO-001");
  await buyer.screenshot({ path: info.outputPath("declaration-acheteur.png"), fullPage: true });
  await buyer.setViewportSize({ width: 320, height: 740 });
  expect(await buyer.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await buyer.setViewportSize(info.project.use.viewport!);
  await submitPayment(buyer);
  await expect(panel(buyer).locator(".payment-totals")).toContainText(
    /175[\s\u202f\u00a0]000 FCFA/,
  );
  await panel(page).getByRole("button", { name: "Vérifier ce versement", exact: true }).click();
  await page.screenshot({ path: info.outputPath("verification-producteur.png"), fullPage: true });
  await panel(page).getByRole("checkbox").check();
  await panel(page).getByRole("button", { name: "Confirmer l’encaissement", exact: true }).click();
  await expect(panel(buyer).locator(".payment-state")).toHaveText("Acompte confirmé");
  await expect(panel(buyer).locator(".payment-totals")).toContainText(
    /150[\s\u202f\u00a0]000 FCFA/,
  );
  await openPayment(page, true, "150000");
  await submitPayment(page, true);
  await expect(panel(buyer).locator(".payment-state")).toHaveText("Réglé en démo");
  const state = await snapshot(page, id);
  expect(state).toMatchObject({ physical: 2000, reserved: 1000, exits: 0, stage: "confirmed" });
  expect(state.payments.map((p) => p.status)).toEqual(["confirmed", "confirmed"]);
  await page.goto("/producteur/commandes/paiements");
  await page.getByRole("button", { name: "Réglées", exact: true }).click();
  await expect(page.locator(".payments-overview-row")).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("reglements-producteur.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await buyer.goto("/commandes/paiements");
  await buyer.getByRole("button", { name: "À vérifier", exact: true }).click();
  await expect(buyer.locator(".payments-overview-row")).toHaveCount(0);
  await buyer.getByRole("button", { name: "Réglées", exact: true }).click();
  await expect(buyer.locator(".payments-overview-row")).toHaveCount(1);
  await buyer.getByRole("searchbox").fill("introuvable");
  await expect(buyer.locator(".payments-overview-row")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("refus motivé : solde inchangé, déclaration conservée et nouveau versement possible", async ({
  page,
  context,
}) => {
  const id = await confirmed(page);
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await openPayment(buyer, false, "175000");
  await submitPayment(buyer);
  await expect(
    panel(buyer).getByRole("button", { name: "Déclarer un versement", exact: true }),
  ).toHaveCount(0);
  await panel(page).getByRole("button", { name: "Refuser", exact: true }).click();
  await panel(page).getByRole("button", { name: "Confirmer le refus", exact: true }).click();
  await expect(panel(page).getByRole("alert")).toContainText("motif du refus");
  await panel(page)
    .getByLabel("Motif du refus", { exact: true })
    .fill("Versement non retrouvé dans le relevé de démonstration");
  await panel(page).getByRole("button", { name: "Confirmer le refus", exact: true }).click();
  await expect(panel(buyer).locator(".payment-decision")).toContainText("Versement non retrouvé");
  await openPayment(buyer, false, "175000");
  await submitPayment(buyer);
  const state = await snapshot(page, id);
  expect(state.payments.map((p) => p.status)).toEqual(["rejected", "pending"]);
  expect(state.stage).toBe("confirmed");
});

test("contrôles des montants, dates, références et double affectation", async ({ page }) => {
  const id = await confirmed(page);
  await page.goto(`/commandes/${id}`);
  await openPayment(page, false, "0");
  for (const amount of ["0", "-1", "25.5", "175001"]) {
    await panel(page).getByLabel("Montant du versement (FCFA)", { exact: true }).fill(amount);
    await panel(page)
      .getByRole("button", { name: "Enregistrer ma déclaration", exact: true })
      .click();
    await expect(panel(page).getByRole("alert")).toContainText(
      amount === "175001" ? "dépasse le solde" : "montant positif",
    );
  }
  await panel(page).getByLabel("Montant du versement (FCFA)", { exact: true }).fill("25000");
  await panel(page).getByLabel("Date du versement", { exact: true }).fill("2099-01-01");
  await panel(page)
    .getByRole("button", { name: "Enregistrer ma déclaration", exact: true })
    .click();
  await expect(panel(page).getByRole("alert")).toContainText("date de versement valide");
  await panel(page).getByLabel("Date du versement", { exact: true }).fill("2020-01-01");
  await panel(page)
    .getByLabel("Référence du versement (facultatif)", { exact: true })
    .fill("RECU-DEMO-01");
  await submitPayment(page);
  await openPayment(page);
  await panel(page)
    .getByLabel("Référence du versement (facultatif)", { exact: true })
    .fill("recu-demo-01");
  await panel(page)
    .getByRole("button", { name: "Enregistrer ma déclaration", exact: true })
    .click();
  await expect(panel(page).getByRole("alert")).toContainText("référence est déjà utilisée");
  expect((await snapshot(page, id)).payments).toHaveLength(1);
});

test("saisies et confirmations concurrentes : une seule écriture et aucun dépassement", async ({
  page,
  context,
}) => {
  const id = await confirmed(page);
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await openPayment(buyer, false, "175000");
  await openPayment(page, true, "175000");
  await submitPayment(buyer);
  await panel(page).getByRole("button", { name: "Confirmer la saisie", exact: true }).click();
  await expect(panel(page).getByRole("alert")).toContainText("Cette commande a évolué");
  await page.reload();
  const other = await context.newPage();
  await other.goto(`/producteur/commandes/${id}`);
  for (const current of [page, other]) {
    await panel(current)
      .getByRole("button", { name: "Vérifier ce versement", exact: true })
      .click();
    await panel(current).getByRole("checkbox").check();
  }
  await panel(page).getByRole("button", { name: "Confirmer l’encaissement", exact: true }).click();
  await expect(panel(page).locator("form")).toHaveCount(0);
  await panel(other).getByRole("button", { name: "Confirmer l’encaissement", exact: true }).click();
  await expect(panel(other).getByRole("alert")).toContainText("Cette commande a évolué");
  const state = await snapshot(page, id);
  expect(state.payments).toHaveLength(1);
  expect(state.payments[0].status).toBe("confirmed");
  expect(state.version).toBe(4);
});

test("transport : règlement séparé et tarif protégé jusqu’à régularisation", async ({
  page,
  context,
}) => {
  const id = await confirmed(page, true);
  await prepareReady(page);
  await page.getByRole("button", { name: "Proposer une livraison", exact: true }).click();
  await page.getByLabel("Organisation du transport", { exact: true }).selectOption("partner");
  await page
    .getByLabel("Responsable du transport", { exact: true })
    .fill("Transporteur de démonstration");
  await page.getByLabel("Frais de livraison (FCFA)", { exact: true }).fill("2500");
  await page.getByRole("button", { name: "Soumettre la proposition", exact: true }).click();
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await buyer.getByRole("button", { name: "Examiner la proposition", exact: true }).click();
  await buyer.getByRole("button", { name: "Confirmer mon accord", exact: true }).click();
  await openPayment(buyer, false, "2500");
  await panel(buyer)
    .getByLabel("Affectation du versement", { exact: true })
    .selectOption("transport");
  await submitPayment(buyer);
  await expect(panel(buyer).locator(".payment-history")).toContainText(
    "Bénéficiaire déclaré : Transporteur de démonstration",
  );
  await expect(
    page.getByRole("button", { name: "Modifier l’organisation", exact: true }),
  ).toBeDisabled();
  await expect(
    buyer.getByRole("button", { name: "Demander une modification", exact: true }),
  ).toBeDisabled();
  await panel(page).getByRole("button", { name: "Refuser", exact: true }).click();
  await panel(page)
    .getByLabel("Motif du refus", { exact: true })
    .fill("Transporteur non réglé dans la démonstration");
  await panel(page).getByRole("button", { name: "Confirmer le refus", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Modifier l’organisation", exact: true }),
  ).toBeEnabled();
  expect(await snapshot(page, id)).toMatchObject({ physical: 2000, reserved: 1000, exits: 0 });
});

test("stockage indisponible et hors connexion : aucun faux règlement", async ({
  page,
  context,
}) => {
  const id = await confirmed(page);
  await openPayment(page, true);
  await context.setOffline(true);
  await expect(
    panel(page).getByRole("button", { name: "Confirmer la saisie", exact: true }),
  ).toBeDisabled();
  await context.setOffline(false);
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "orders")
        throw new DOMException("Stockage indisponible", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await panel(page).getByRole("button", { name: "Confirmer la saisie", exact: true }).click();
  await expect(panel(page).getByRole("alert")).toContainText("Le règlement n’a pas été enregistré");
  expect(await snapshot(page, id)).toMatchObject({
    payments: [],
    version: 2,
    physical: 2000,
    reserved: 1000,
  });
  await page.reload();
  await expect(panel(page).locator(".payment-state")).toHaveText("À régler");
});

test("règlement complet avant retrait : réception indépendante et encaissements conservés", async ({
  page,
  context,
}) => {
  const id = await confirmed(page);
  await openPayment(page, true, "175000");
  await submitPayment(page, true);
  await prepareReady(page);
  await page.getByRole("button", { name: "Enregistrer le retrait", exact: true }).click();
  await page.getByLabel("Lieu de remise", { exact: true }).fill("Magasin de démonstration");
  await page.locator(".fulfillment-panel").getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmer la remise", exact: true }).click();
  const buyer = await context.newPage();
  await buyer.goto(`/commandes/${id}`);
  await buyer.getByRole("button", { name: "Confirmer la réception", exact: true }).click();
  await buyer.locator(".fulfillment-panel").getByRole("checkbox").check();
  await buyer.getByRole("button", { name: "Confirmer ma réception", exact: true }).click();
  await expect(panel(buyer).locator(".payment-state")).toHaveText("Réglé en démo");
  const state = await snapshot(buyer, id);
  expect(state).toMatchObject({ physical: 1500, reserved: 500, exits: 1, stage: "delivered" });
  expect(state.payments).toHaveLength(1);
});

test("réservation et autre producteur : suivi financier limité aux commandes acceptées", async ({
  page,
}) => {
  const id = await confirmed(page, false, "LOT-002");
  await expect(panel(page)).toHaveCount(0);
  await page.goto(`/producteur/commandes/${id}`);
  await expect(
    page.getByRole("heading", { name: "Commande indisponible", exact: true }),
  ).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
  await page.goto("/producteur/commandes/paiements");
  await expect(
    page.getByRole("heading", { name: "Aucun règlement à suivre", exact: true }),
  ).toBeVisible();
  await page.goto("/commandes/paiements");
  await expect(
    page.getByRole("heading", { name: "Aucun règlement à suivre", exact: true }),
  ).toBeVisible();
});
