import { getFounderRegistrationEnabled, getMentorRegistrationEnabled } from "@/lib/registration";
import { getTranslator } from "@/lib/i18n/server";
import { getLocale } from "@/lib/i18n/server";
import { localizePath } from "@/lib/i18n/config";
import type { Metadata } from "next";
import { AuthEntry } from "@/components/auth-entry";
import { RegistrationClosed } from "@/components/registration-closed";
import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslator();
  return { title: t("Créer mon compte porteur de projet — CNX") };
}
export default async function CandidateRegistration() {
  if (!(await getFounderRegistrationEnabled())) {
    if (await getMentorRegistrationEnabled())
      redirect(localizePath("/inscription/mentor", await getLocale()));
    return <RegistrationClosed role="porteur" />;
  }
  if (await getCurrentUser()) redirect(localizePath("/compte", await getLocale()));
  return <AuthEntry mode="register" initialRole="porteur" founderRegistrationOpen />;
}
