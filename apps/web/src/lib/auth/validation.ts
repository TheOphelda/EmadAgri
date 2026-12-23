export type PublicAccountType = "producer" | "buyer_individual" | "buyer_business";
export type RegistrationValues = {
  accountType: PublicAccountType;
  fullName: string;
  company: string;
  phone: string;
  password: string;
  confirmation: string;
};
export type FormErrors = Partial<Record<keyof RegistrationValues, string>>;

// Convention d'interface du pilote : le backend devra valider le numéro et sa possession.
export function normalizeSenegalPhone(value: string): string | undefined {
  const compact = value.trim().replace(/[\s().-]/g, "");
  const national = compact.replace(/^(?:\+221|00221)/, "");
  return /^[1-9]\d{8}$/.test(national) ? `+221${national}` : undefined;
}

export function validatePhone(phone: string) {
  return normalizeSenegalPhone(phone)
    ? undefined
    : "Saisissez un numéro sénégalais à 9 chiffres, par exemple 77 123 45 67.";
}

export function validateLogin(phone: string, password: string): FormErrors {
  return {
    phone: validatePhone(phone),
    password:
      password.length === 0
        ? "Saisissez votre mot de passe."
        : password.length > 128
          ? "Le mot de passe ne doit pas dépasser 128 caractères."
          : undefined,
  };
}

export function validateRegistration(values: RegistrationValues): FormErrors {
  return {
    fullName:
      values.fullName.trim().length < 2
        ? "Saisissez votre nom complet."
        : values.fullName.trim().length > 100
          ? "Limitez le nom à 100 caractères."
          : undefined,
    company:
      values.accountType === "buyer_business" && values.company.trim().length < 2
        ? "Saisissez le nom de votre structure."
        : values.company.length > 150
          ? "Limitez le nom de la structure à 150 caractères."
          : undefined,
    phone: validatePhone(values.phone),
    password:
      values.password.length < 12
        ? "Choisissez un mot de passe d’au moins 12 caractères."
        : values.password.length > 128
          ? "Le mot de passe ne doit pas dépasser 128 caractères."
          : undefined,
    confirmation: !values.confirmation
      ? "Confirmez votre mot de passe."
      : values.confirmation !== values.password
        ? "Les deux mots de passe doivent être identiques."
        : undefined,
  };
}

export function hasErrors(errors: FormErrors) {
  return Object.values(errors).some(Boolean);
}
