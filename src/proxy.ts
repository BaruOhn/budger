// src/middleware.ts
import NextAuth from "next-auth";
import { NextResponse } from "next/server";

// Middleware v Next.js běží na tzv. Edge runtime, který nepodporuje Node.js knihovny (jako bcrypt nebo pg).
// Proto zde pro Middleware musíme vytvořit "osekanou" konfiguraci Auth.js, která neobsahuje Prisma adaptér.
const authConfig = {
  providers: [],
  pages: {
    signIn: "/login",
  },
};

const { auth } = NextAuth(authConfig);

// Cesty, které jsou veřejné a nevyžadují přihlášení
const publicRoutes = [
  "/login", 
  "/forgot-password",
  "/reset-password"   
];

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
  // Tento regulární výraz ignoruje statické soubory (jako obrázky, CSS) a API routy
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};