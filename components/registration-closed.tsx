import { Brand } from "@/components/brand";
import { Link } from "@/components/i18n";
import { getTranslator } from "@/lib/i18n/server";

export async function RegistrationClosed({ role }: { role: "mentor" | "porteur" }) {
  const t = await getTranslator();
  return (
    <div className="auth-page">
      <header className="welcome-header welcome-container">
        <Brand />
        <Link className="auth-back" href="/">
          {t("Revenir à l’accueil")}
        </Link>
      </header>
      <main className="auth-main welcome-container">
        <div className="auth-panel">
          <h1>{t("Bientôt disponible")}</h1>
          <p className="auth-lead">
            {t(
              role === "mentor"
                ? "Les inscriptions Mentor sont actuellement fermées."
                : "Les inscriptions Mentee sont actuellement fermées.",
            )}
          </p>
          <Link className="auth-submit" href="/connexion">
            {t("Se connecter")}
          </Link>
        </div>
      </main>
    </div>
  );
}
