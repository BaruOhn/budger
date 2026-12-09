import { NextResponse } from "next/server";

/*
 * Proxy používá stejnou konfiguraci jako zbytek aplikace, takže
 * i zde se ověřuje verze session (jwt callback v src/auth.ts).
 * Neplatné přihlášení tu Auth.js rovnou smaže z cookie. Proxy
 * v Next.js 16 běží v Node.js, takže Prisma zde funguje.
 */
import { auth } from "@/auth";

import {
  createContentSecurityPolicy,
  createNonce,
} from "@/lib/content-security-policy";
import {
  isInvitePath,
  parseReturnPath,
  RETURN_PATH_PARAM,
} from "@/lib/return-path";

// Cesty, které jsou veřejné a nevyžadují přihlášení
const publicRoutes = ["/login", "/forgot-password", "/reset-password"];

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  const isPublicRoute = publicRoutes.includes(nextUrl.pathname);

  // Pokud uživatel NENÍ přihlášený a snaží se jít na chráněnou stránku
  if (!isLoggedIn && !isPublicRoute) {
    const loginUrl = new URL("/login", nextUrl);

    /*
     * Z pozvánky do peněženky (NEW-8 S3) se po přihlášení nebo
     * registraci vrátí zpět – i s klíčem pozvánky.
     */
    if (isInvitePath(nextUrl.pathname)) {
      loginUrl.searchParams.set(
        RETURN_PATH_PARAM,
        `${nextUrl.pathname}${nextUrl.search}`,
      );
    }

    return NextResponse.redirect(loginUrl);
  }

  /*
   * Přihlášeného uživatele vrátíme z /login rovnou do jeho poslední
   * peněženky, nebo na pozvánku, ze které na přihlášení přišel.
   */
  if (isLoggedIn && isPublicRoute) {
    const returnPath = parseReturnPath(
      nextUrl.searchParams.get(RETURN_PATH_PARAM),
    );

    return NextResponse.redirect(new URL(returnPath ?? "/", nextUrl));
  }

  /*
   * Pokud je vše v pořádku, propustíme požadavek dál s novou CSP.
   * Next.js si nonce přečte z hlavičky požadavku a přidá ho ke svým
   * skriptům; layout ho čte z x-nonce pro skript přepínače motivu.
   */
  const nonce = createNonce();
  const contentSecurityPolicy = createContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", contentSecurityPolicy);

  return response;
});

// Zde definujeme, na které cesty se má Middleware aplikovat
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
