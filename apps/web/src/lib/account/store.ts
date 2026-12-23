import { demoStockDatabase, notifyStockChange } from "@/lib/agent/stock";
import { normalizeSenegalPhone } from "@/lib/auth/validation";
import { defaultAccount, validateAccount } from "./profile";
import type { AccountRecord, AccountRole, AccountValues } from "./types";

export class AccountError extends Error {}
export async function saveAccount(
  role: AccountRole,
  expectedVersion: number,
  values: AccountValues,
  reset = false,
) {
  if (!["producer", "buyer"].includes(role))
    throw new AccountError("Cet espace de compte n’est pas disponible.");
  const defaults = defaultAccount(role);
  const nextValues = reset ? defaults : values;
  if (Object.values(validateAccount(nextValues, role)).some(Boolean))
    throw new AccountError("Vérifiez les informations du formulaire.");
  const db = demoStockDatabase();
  await db.transaction("rw", db.accounts, async () => {
    const current = await db.accounts.get(defaults.id);
    if ((current?.version ?? 0) !== expectedVersion)
      throw new AccountError(
        "Ce profil a été modifié dans un autre onglet. Rechargez ses informations avant d’enregistrer.",
      );
    const next: AccountRecord = {
      id: defaults.id,
      role,
      version: expectedVersion + 1,
      updatedAt: new Date().toISOString(),
      displayName: nextValues.displayName.trim(),
      phone: nextValues.phone.trim() ? normalizeSenegalPhone(nextValues.phone)! : "",
      email: nextValues.email.trim(),
      region: nextValues.region,
      town: nextValues.town.trim(),
      address: nextValues.address.trim(),
      organization:
        role === "buyer" && nextValues.buyerType === "individual"
          ? ""
          : nextValues.organization.trim(),
      buyerType: role === "producer" ? "individual" : nextValues.buyerType,
      notificationView: nextValues.notificationView,
      reduceMotion: nextValues.reduceMotion,
    };
    await db.accounts.put(next);
  });
  notifyStockChange();
}
