"use client";

import { useId, useRef } from "react";
import { Link, useTranslations } from "@/components/i18n";
import "@/app/pathway-action.css";

export function PathwayAction({ role, closed = false }: { role: string; closed?: boolean }) {
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const mentor = role === "mentor";
  const label = mentor ? t("Devenir mentor") : t("Devenir Mentee");

  if (!closed) {
    return (
      <Link href={`/inscription/${role}`} className="cnx-pathway-action">
        {label}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        className="cnx-pathway-action"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        className="cnx-pathway-notice"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            event.currentTarget.close();
        }}
      >
        {mentor && (
          <span className="cnx-preregistration-badge">{t("Préinscriptions ouvertes")}</span>
        )}
        <h3 id={`${id}-title`}>{t(mentor ? "Devenir mentor CNX" : "Bientôt disponible")}</h3>
        <p id={`${id}-description`}>
          {t(
            role === "mentor"
              ? "La plateforme est en préparation. Les préinscriptions Mentor sont ouvertes."
              : "Bientôt vous pourrez créer votre compte, renseigner votre profil Mentee et inscrire votre projet.",
          )}
        </p>
        {mentor && (
          <p className="cnx-preregistration-note">
            {t(
              "Présentez votre profil pour être contacté par l’équipe CNX. Cette démarche ne crée pas de compte et ne valide pas automatiquement votre candidature.",
            )}
          </p>
        )}
        <div className="cnx-pathway-notice-actions">
          {mentor && (
            <Link
              href="/preinscription/mentor"
              className="cnx-pathway-action"
              onClick={() => dialog.current?.close()}
            >
              {t("Remplir le formulaire")}
            </Link>
          )}
          <form method="dialog">
            <button
              className={mentor ? "cnx-pathway-notice-close" : "cnx-pathway-action"}
              type="submit"
            >
              {t("Fermer")}
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
