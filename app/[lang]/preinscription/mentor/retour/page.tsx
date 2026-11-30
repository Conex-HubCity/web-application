import type { Metadata } from "next";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { Link } from "@/components/i18n";
import { getTranslator } from "@/lib/i18n/server";
import { createMentorPreregistrationPaymentService } from "@/lib/mentor-preregistration-payment";
import "@/app/mentor-preregistration.css";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "CNX", robots: { index: false, follow: false } };
}

export default async function MentorPreregistrationReturn({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  return (
    <Suspense fallback={<div className="cnx-preregistration-page" aria-busy="true" />}>
      <ReturnContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ReturnContent({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const params = await searchParams;
  let paid = false;
  if (params.session_id && /^cs_(test_|live_)?[A-Za-z0-9_]{1,240}$/.test(params.session_id)) {
    try {
      paid = await createMentorPreregistrationPaymentService().reconcile(params.session_id);
    } catch {
      paid = false;
    }
  }
  const t = await getTranslator();
  return (
    <div className="cnx-preregistration-page">
      <header className="welcome-header welcome-container">
        <Brand full />
      </header>
      <main className="cnx-preregistration-main">
        <section className="cnx-preregistration-confirmation">
          <p className="cnx-preregistration-hint">{t("Étape 2 sur 2")}</p>
          <h2>{t(paid ? "Préinscription finalisée" : "Vérification de votre paiement")}</h2>
          <p>
            {t(
              paid
                ? "Votre paiement est confirmé. L’équipe CNX étudiera votre préinscription."
                : "Votre paiement n’est pas encore confirmé. Réessayez dans un instant.",
            )}
          </p>
          <p>{t("La préinscription ne vaut pas validation de candidature.")}</p>
          {params.session_id && !paid && (
            <a
              className="cnx-preregistration-finish"
              href={`?session_id=${encodeURIComponent(params.session_id)}`}
            >
              {t("Vérifier à nouveau")}
            </a>
          )}
          <Link className="cnx-preregistration-finish" href="/">
            {t("Retour à l’accueil")}
          </Link>
        </section>
      </main>
    </div>
  );
}
