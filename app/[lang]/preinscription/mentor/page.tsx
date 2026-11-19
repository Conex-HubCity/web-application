import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { Link } from "@/components/i18n";
import { getTranslator } from "@/lib/i18n/server";
import { MentorPreregistrationForm } from "@/components/mentor-preregistration-form";
import "@/app/mentor-preregistration.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslator();
  return { title: t("Préinscription Mentor — CNX"), robots: { index: false, follow: false } };
}
export default async function MentorPreregistration() {
  const t = await getTranslator();
  return (
    <div className="cnx-preregistration-page">
      <header className="welcome-header welcome-container">
        <Brand full />
        <Link className="auth-back" href="/#choix">
          {t("Revenir aux parcours")}
        </Link>
      </header>
      <main className="cnx-preregistration-main">
        <div className="cnx-preregistration-heading">
          <span>{t("Préinscription Mentor")}</span>
          <h1>{t("Devenir mentor CNX")}</h1>
          <p>
            {t("Présentez votre parcours, vos domaines d’accompagnement et vos disponibilités.")}
          </p>
        </div>
        <MentorPreregistrationForm />
      </main>
    </div>
  );
}
