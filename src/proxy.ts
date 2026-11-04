import { NextResponse } from "next/server";

/*
 * Proxy používá stejnou konfiguraci jako zbytek aplikace, takže
 * i zde se ověřuje verze session (jwt callback v src/auth.ts).
 * Neplatné přihlášení tu Auth.js rovnou smaže z cookie. Proxy
 * v Next.js 16 běží v Node.js, takže Prisma zde funguje.
 */
import { auth } from "@/auth";

// Cesty, které jsou veřejné a nevyžadují přihlášení
const publicRoutes = ["/login", "/forgot-password", "/reset-password"];

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  const isPublicRoute = publicRoutes.includes(nextUrl.pathname);

  // Pokud uživatel NENÍ přihlášený a snaží se jít na chráněnou stránku
  if (!isLoggedIn && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // Pokud JE přihlášený a snaží se jít na stránku /login, přesměrujeme ho rovnou do aplikace
  if (isLoggedIn && isPublicRoute) {
    return NextResponse.redirect(new URL("/penezenky", nextUrl));
  }

  // Pokud je vše v pořádku, propustíme požadavek dál
  return NextResponse.next();
});

// Zde definujeme, na které cesty se má Middleware aplikovat
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
