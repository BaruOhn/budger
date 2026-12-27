import { NextResponse } from "next/server";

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

const publicRoutes = ["/prihlaseni", "/zapomenute-heslo", "/obnova-hesla"];

/*
 * Díky `auth()` ověříme verzi session v databázi už tady, takže zařízení
 * odhlášené změnou hesla hned přesměrujeme na přihlášení. Dotaz do
 * databáze funguje jen proto, že proxy v Next.js 16 běží v Node.js.
 */
export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const isPublicRoute = publicRoutes.includes(nextUrl.pathname);

  if (!isLoggedIn && !isPublicRoute) {
    const loginUrl = new URL("/prihlaseni", nextUrl);

    // Pozvánka si adresu zapamatuje i s klíčem, aby po přihlášení šla přijmout.
    if (isInvitePath(nextUrl.pathname)) {
      loginUrl.searchParams.set(
        RETURN_PATH_PARAM,
        `${nextUrl.pathname}${nextUrl.search}`,
      );
    }

    return NextResponse.redirect(loginUrl);
  }

  /*
   * Přihlášeného uživatele z veřejné stránky pošleme do aplikace,
   * a pokud přišel z pozvánky, rovnou na ni.
   */
  if (isLoggedIn && isPublicRoute) {
    const returnPath = parseReturnPath(
      nextUrl.searchParams.get(RETURN_PATH_PARAM),
    );

    return NextResponse.redirect(new URL(returnPath ?? "/", nextUrl));
  }

  /*
   * Hlavička CSP povolí prohlížeči spustit jen skripty
   * označené náhodným kódem (nonce) z tohoto požadavku – vložený cizí
   * skript ho nezná.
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

/*
 * Proxy nespouštíme pro API (přihlášení hlídá samo a odpovídá JSON) ani pro
 * soubory, které přihlášení nepotřebují (statické soubory, obrázky, manifest).
 */
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
