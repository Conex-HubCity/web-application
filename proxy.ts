import { NextRequest, NextResponse } from "next/server";
import { isFounderRegistrationEnabled, isMentorRegistrationEnabled } from "@/lib/release";
import { isLocale, LOCALE_COOKIE, localizePath, preferredLocale } from "@/lib/i18n/config";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const language = pathname.split("/")[1];
  const publicPath = isLocale(language) ? pathname.slice(language.length + 1) : pathname;
  const signup = /^\/inscription\/(mentor|porteur)\/?$/.exec(publicPath);
  if (request.method === "POST" && signup) {
    const mentor = signup[1] === "mentor";
    if (!(mentor ? isMentorRegistrationEnabled() : isFounderRegistrationEnabled())) {
      return NextResponse.json(
        {
          code: "REGISTRATION_CLOSED",
          error: mentor
            ? "Les inscriptions Mentor sont actuellement fermées."
            : "Les inscriptions Mentee sont actuellement fermées.",
        },
        { status: 403, headers: { "Cache-Control": "private, no-store" } },
      );
    }
  }
  if (isLocale(language)) {
    const response = NextResponse.next();
    if (request.cookies.get(LOCALE_COOKIE)?.value !== language)
      response.cookies.set(LOCALE_COOKIE, language, {
        path: "/",
        sameSite: "lax",
        maxAge: 31536000,
        httpOnly: true,
        secure: request.nextUrl.protocol === "https:",
      });
    return response;
  }
  // Only redirect existing legacy entry points. Unknown locales remain 404s.
  if (
    pathname !== "/" &&
    !/^\/(connexion|inscription|preinscription|compte|certification|mentor|admin|verification-email|charte-mentorat|contribution|mot-de-passe-oublie|definir-mot-de-passe)(\/|$)/.test(
      pathname,
    )
  )
    return NextResponse.next();
  const locale = preferredLocale(
    request.cookies.get(LOCALE_COOKIE)?.value,
    request.headers.get("accept-language"),
  );
  const url = request.nextUrl.clone();
  url.pathname = localizePath(pathname, locale);
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Vary", "Cookie, Accept-Language");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/((?!api|_next|assets|favicon.ico|robots.txt|sitemap.xml).*)"] };
