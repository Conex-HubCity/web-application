"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocale, useTranslations } from "@/components/i18n";
import { DOMAINS, EXPERIENCE, AVAILABILITY, LANGUAGES } from "@/lib/mentor-preregistration-policy";

function Field({
  label,
  required = false,
  wide = false,
  children,
}: {
  label: string;
  required?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={"cnx-preregistration-field" + (wide ? " cnx-preregistration-wide" : "")}>
      <span>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </span>
      {children}
    </label>
  );
}

export function MentorPreregistrationForm() {
  const t = useTranslations();
  const id = useId();
  const [domains, setDomains] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const locale = useLocale();
  const submissionKey = useRef<string | null>(null);
  const sending = useRef(false);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const confirmationRef = useRef<HTMLElement>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    setError("");
    if (!domains.length || !languages.length) {
      setError("Sélectionnez vos domaines et vos langues d’accompagnement.");
      requestAnimationFrame(() => statusRef.current?.focus());
      return;
    }
    const form = new FormData(event.currentTarget);
    const data = {
      ...Object.fromEntries(form),
      domains,
      languages,
      adult: form.has("adult"),
      consent: form.has("consent"),
      locale,
    };
    sending.current = true;
    setPending(true);
    try {
      submissionKey.current ??= crypto.randomUUID();
      const response = await fetch("/api/preinscriptions/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": submissionKey.current },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok || result.saved !== true)
        throw new Error(result.error || "L’enregistrement a échoué. Réessayez dans un instant.");
      setSaved(true);
      requestAnimationFrame(() => {
        confirmationRef.current?.focus();
        confirmationRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    } catch (failure) {
      setError(
        failure instanceof Error &&
          [
            "Vérifiez les champs du formulaire.",
            "Sélectionnez vos domaines et vos langues d’accompagnement.",
            "Confirmez votre majorité et votre consentement.",
            "Adresse e-mail invalide.",
            "Indiquez un lien http ou https valide.",
            "Trop de tentatives. Réessayez dans 15 minutes.",
          ].includes(failure.message)
          ? failure.message
          : "L’enregistrement a échoué. Réessayez dans un instant.",
      );
      requestAnimationFrame(() => statusRef.current?.focus());
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  if (saved)
    return (
      <section
        className="cnx-preregistration-confirmation"
        ref={confirmationRef}
        tabIndex={-1}
        aria-labelledby={id + "-saved"}
      >
        <p className="cnx-preregistration-hint">{t("Étape 2 sur 2")}</p>
        <h2 id={id + "-saved"}>{t("Finaliser votre préinscription")}</h2>
        <p>{t("Votre profil est enregistré. Paiement en attente.")}</p>
        <p>{t("La préinscription ne vaut pas validation de candidature.")}</p>
        <div className="cnx-preregistration-contribution">
          <h3>
            {t("Contribution CNX")} <span>30 USD</span>
          </h3>
          <p>{t("Paiement obligatoire pour finaliser votre préinscription.")}</p>
          <button type="button" disabled>
            {t("Paiement bientôt disponible")}
          </button>
        </div>
        <Link className="cnx-preregistration-finish" href="/">
          {t("Retour à l’accueil")}
        </Link>
      </section>
    );
  return (
    <form
      className="cnx-preregistration-form"
      method="post"
      action="/api/preinscriptions/mentor"
      onSubmit={submit}
      aria-label={t("Préinscription Mentor")}
      aria-busy={pending}
    >
      <p className="cnx-preregistration-hint">{t("Étape 1 sur 2")}</p>
      <p className="cnx-preregistration-hint">{t("30 USD — paiement obligatoire à l’étape 2.")}</p>
      <p className="cnx-preregistration-hint">{t("Champs obligatoires : *")}</p>
      <fieldset>
        <legend>{t("Votre profil")}</legend>
        <div className="cnx-preregistration-grid">
          <Field label={t("Prénom")} required>
            <input name="firstName" autoComplete="given-name" maxLength={60} required />
          </Field>
          <Field label={t("Nom")} required>
            <input name="lastName" autoComplete="family-name" maxLength={100} required />
          </Field>
          <Field label={t("Adresse e-mail")} required>
            <input name="email" type="email" autoComplete="email" maxLength={254} required />
          </Field>
          <Field label={t("WhatsApp avec indicatif du pays (facultatif)")}>
            <input name="whatsapp" type="tel" autoComplete="tel" maxLength={30} />
          </Field>
          <Field label={t("Pays de résidence")} required>
            <input name="country" autoComplete="country-name" maxLength={100} required />
          </Field>
          <Field label={t("Ville de résidence")} required>
            <input name="city" autoComplete="address-level2" maxLength={100} required />
          </Field>
          <Field label={t("Fonction actuelle")} required>
            <input name="position" autoComplete="organization-title" maxLength={150} required />
          </Field>
          <Field label={t("Organisation (facultatif)")}>
            <input name="organization" autoComplete="organization" maxLength={150} />
          </Field>
          <Field label={t("LinkedIn ou présentation professionnelle (facultatif)")} wide>
            <input name="professionalUrl" type="url" placeholder="https://" maxLength={500} />
          </Field>
          <Field label={t("Votre parcours professionnel en quelques lignes")} required wide>
            <textarea name="professionalBackground" rows={4} maxLength={1500} required />
          </Field>
        </div>
      </fieldset>
      <fieldset>
        <legend>{t("Votre accompagnement")}</legend>
        <div className="cnx-preregistration-grid">
          <div
            className="cnx-preregistration-wide"
            role="group"
            aria-labelledby={id + "-domains"}
            aria-describedby={id + "-domains-hint"}
          >
            <p className="cnx-preregistration-label" id={id + "-domains"}>
              {t("Domaines d’accompagnement")} *
            </p>
            <p className="cnx-preregistration-hint" id={id + "-domains-hint"}>
              {t("Choisissez jusqu’à trois domaines.")}{" "}
              <span aria-live="polite">{domains.length}/3</span>
            </p>
            <div className="cnx-preregistration-choices">
              {DOMAINS.map((domain) => (
                <label className="cnx-preregistration-check" key={domain}>
                  <input
                    type="checkbox"
                    name="domains"
                    value={domain}
                    checked={domains.includes(domain)}
                    disabled={domains.length >= 3 && !domains.includes(domain)}
                    onChange={(event) =>
                      setDomains((current) =>
                        event.target.checked
                          ? [...current, domain]
                          : current.filter((value) => value !== domain),
                      )
                    }
                  />
                  <span>{t(domain)}</span>
                </label>
              ))}
            </div>
            {domains.includes("Autre") && (
              <Field label={t("Précisez votre domaine")} required>
                <input name="otherDomain" maxLength={150} required />
              </Field>
            )}
          </div>
          <Field label={t("Années d’expérience")} required>
            <select name="experience" defaultValue="" required>
              <option value="" disabled>
                {t("Sélectionner")}
              </option>
              {EXPERIENCE.map((value) => (
                <option key={value} value={value}>
                  {t(value)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Secteurs d’expérience")} required>
            <input name="sectors" maxLength={250} required />
          </Field>
          <Field label={t("Expérience de mentorat (facultatif)")} wide>
            <textarea name="mentoringExperience" rows={3} maxLength={1000} />
          </Field>
        </div>
      </fieldset>
      <fieldset>
        <legend>{t("Votre engagement")}</legend>
        <div className="cnx-preregistration-grid">
          <Field label={t("Pourquoi souhaitez-vous rejoindre CNX ?")} required wide>
            <textarea name="motivation" rows={4} maxLength={1200} required />
          </Field>
          <Field label={t("Disponibilité par mois")} required wide>
            <select name="monthlyAvailability" defaultValue="" required>
              <option value="" disabled>
                {t("Sélectionner")}
              </option>
              {AVAILABILITY.map((value) => (
                <option key={value} value={value}>
                  {t(value)}
                </option>
              ))}
            </select>
          </Field>
          <div
            className="cnx-preregistration-wide"
            role="group"
            aria-labelledby={id + "-languages"}
          >
            <p className="cnx-preregistration-label" id={id + "-languages"}>
              {t("Langues d’accompagnement")} *
            </p>
            <div className="cnx-preregistration-languages">
              {LANGUAGES.map((language) => (
                <label className="cnx-preregistration-check" key={language}>
                  <input
                    type="checkbox"
                    name="languages"
                    value={language}
                    checked={languages.includes(language)}
                    onChange={(event) =>
                      setLanguages((current) =>
                        event.target.checked
                          ? [...current, language]
                          : current.filter((value) => value !== language),
                      )
                    }
                  />
                  <span>{t(language)}</span>
                </label>
              ))}
            </div>
            {languages.includes("Autre") && (
              <Field label={t("Précisez les autres langues")} required>
                <input name="otherLanguages" maxLength={150} required />
              </Field>
            )}
          </div>
          <Field label={t("Une remarque ou une question ? (facultatif)")} wide>
            <textarea name="comments" rows={3} maxLength={1000} />
          </Field>
        </div>
      </fieldset>
      <div className="cnx-preregistration-consent">
        <label className="cnx-preregistration-check">
          <input name="adult" type="checkbox" required />
          <span>{t("Je confirme être majeur(e).")} *</span>
        </label>
        <label className="cnx-preregistration-check">
          <input name="consent" type="checkbox" required />
          <span>
            {t(
              "J’accepte que l’équipe CNX utilise les informations transmises pour étudier ma préinscription comme mentor et me contacter au sujet du programme.",
            )}{" "}
            *
          </span>
        </label>
        <Link href="/confidentialite" target="_blank" rel="noopener noreferrer">
          {t("Politique de confidentialité")}
        </Link>
      </div>
      {error && (
        <p ref={statusRef} tabIndex={-1} role="alert" className="cnx-preregistration-error">
          {t(error)}
        </p>
      )}
      <div className="cnx-preregistration-submit">
        <button type="submit" disabled={pending}>
          {t(pending ? "Enregistrement…" : "Continuer vers le paiement")}
        </button>
        <p>{t("La préinscription ne vaut pas validation de candidature.")}</p>
      </div>
    </form>
  );
}
