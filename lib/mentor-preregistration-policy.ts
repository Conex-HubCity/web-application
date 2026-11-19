export const MENTOR_PREREGISTRATION_CONSENT_VERSION = "2026-11-19";
export const DOMAINS = [
  "Structuration de projet et stratégie",
  "Étude de marché et modèle économique",
  "Développement de produits ou de services",
  "Technologies et numérique",
  "Marketing, communication et vente",
  "Gestion financière",
  "Recherche de financement et préparation au pitch",
  "Leadership, recrutement et gestion d’équipe",
  "Aspects juridiques et administratifs",
  "Autre",
] as const;
export const EXPERIENCE = ["Moins de 3 ans", "3 à 5 ans", "6 à 10 ans", "Plus de 10 ans"] as const;
export const AVAILABILITY = [
  "Moins de 2 heures",
  "2 à 4 heures",
  "5 à 8 heures",
  "Plus de 8 heures",
] as const;
export const LANGUAGES = ["Français", "Anglais", "Autre"] as const;

export class PreregistrationError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

export function validateMentorPreregistration(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new PreregistrationError("Vérifiez les champs du formulaire.");
  }
  const raw = input as Record<string, unknown>;
  function text(key: string, max: number, required = false): string {
    const value = raw[key] ?? "";
    if (
      typeof value !== "string" ||
      value.includes("\0") ||
      value.length > max ||
      (required && !value.trim())
    ) {
      throw new PreregistrationError("Vérifiez les champs du formulaire.");
    }
    return value.trim();
  }
  function choices(key: string, allowed: readonly string[], max: number) {
    const values = raw[key];
    if (
      !Array.isArray(values) ||
      values.length < 1 ||
      values.length > max ||
      new Set(values).size !== values.length ||
      values.some((value) => typeof value !== "string" || !allowed.includes(value))
    ) {
      throw new PreregistrationError("Sélectionnez vos domaines et vos langues d’accompagnement.");
    }
    return values as string[];
  }
  function choice(key: string, allowed: readonly string[]) {
    const value = text(key, 50, true);
    if (!allowed.includes(value))
      throw new PreregistrationError("Vérifiez les champs du formulaire.");
    return value;
  }
  if (raw.adult !== true || raw.consent !== true) {
    throw new PreregistrationError("Confirmez votre majorité et votre consentement.");
  }
  const email = text("email", 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new PreregistrationError("Adresse e-mail invalide.");
  const professionalUrl = text("professionalUrl", 500);
  if (professionalUrl) {
    try {
      const url = new URL(professionalUrl);
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password)
        throw new Error();
    } catch {
      throw new PreregistrationError("Indiquez un lien http ou https valide.");
    }
  }
  const domains = choices("domains", DOMAINS, 3);
  const languages = choices("languages", LANGUAGES, 3);
  return {
    firstName: text("firstName", 60, true),
    lastName: text("lastName", 100, true),
    email,
    whatsapp: text("whatsapp", 30),
    country: text("country", 100, true),
    city: text("city", 100, true),
    position: text("position", 150, true),
    organization: text("organization", 150),
    professionalUrl,
    professionalBackground: text("professionalBackground", 1500, true),
    domains,
    otherDomain: domains.includes("Autre") ? text("otherDomain", 150, true) : "",
    experience: choice("experience", EXPERIENCE),
    sectors: text("sectors", 250, true),
    mentoringExperience: text("mentoringExperience", 1000),
    motivation: text("motivation", 1200, true),
    monthlyAvailability: choice("monthlyAvailability", AVAILABILITY),
    languages,
    otherLanguages: languages.includes("Autre") ? text("otherLanguages", 150, true) : "",
    comments: text("comments", 1000),
    locale: raw.locale === "en" ? "en" : "fr",
  };
}
