import { demoBuyerId } from "@/lib/buyer/types";
import { demoProducer } from "@/lib/producer/orders";
import { normalizeSenegalPhone } from "@/lib/auth/validation";
import type { AccountErrors, AccountRecord, AccountRole, AccountValues } from "./types";

export const accountRegions = [
  "Dakar",
  "Diourbel",
  "Fatick",
  "Kaffrine",
  "Kaolack",
  "Kédougou",
  "Kolda",
  "Louga",
  "Matam",
  "Saint-Louis",
  "Sédhiou",
  "Tambacounda",
  "Thiès",
  "Ziguinchor",
];
export function defaultAccount(role: AccountRole): AccountRecord {
  return {
    id: role === "producer" ? demoProducer.id : demoBuyerId,
    role,
    version: 0,
    displayName: role === "producer" ? demoProducer.name : "Acheteur de démonstration",
    phone: "",
    email: "",
    region: role === "producer" ? "Thiès" : "",
    town: role === "producer" ? "Mboro" : "",
    address: "",
    organization: "",
    buyerType: "individual",
    notificationView: "all",
    reduceMotion: false,
  };
}
export function accountFor(records: AccountRecord[], role: AccountRole): AccountRecord {
  const fallback = defaultAccount(role);
  return records.find((record) => record.id === fallback.id && record.role === role) ?? fallback;
}
export function validateAccount(values: AccountValues, role: AccountRole): AccountErrors {
  return {
    displayName:
      values.displayName.trim().length < 2 || values.displayName.trim().length > 100
        ? "Indiquez un nom d’affichage de 2 à 100 caractères."
        : undefined,
    phone:
      values.phone.trim() && !normalizeSenegalPhone(values.phone)
        ? "Saisissez un numéro sénégalais à 9 chiffres, avec ou sans +221."
        : undefined,
    email:
      values.email.trim() &&
      (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) || values.email.trim().length > 254)
        ? "Vérifiez l’adresse e-mail."
        : undefined,
    region:
      values.region && !accountRegions.includes(values.region)
        ? "Choisissez une région de la liste."
        : undefined,
    town: values.town.trim().length > 100 ? "Limitez la localité à 100 caractères." : undefined,
    address: values.address.trim().length > 300 ? "Limitez l’adresse à 300 caractères." : undefined,
    organization:
      values.organization.trim().length > 150 ||
      (role === "buyer" && values.buyerType === "business" && values.organization.trim().length < 2)
        ? "Indiquez un nom de structure de 2 à 150 caractères."
        : undefined,
    buyerType: !["individual", "business"].includes(values.buyerType)
      ? "Choisissez un type d’acheteur valide."
      : undefined,
    notificationView: !["all", "unread"].includes(values.notificationView)
      ? "Choisissez un affichage valide."
      : undefined,
    reduceMotion:
      typeof values.reduceMotion !== "boolean" ? "Vérifiez la préférence d’animation." : undefined,
  };
}
