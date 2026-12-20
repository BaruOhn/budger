import NextAuth, { CredentialsSignin } from "next-auth";
import { prisma } from "@/lib/prisma";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { normalizeEmail } from "@/features/auth/validation";
import { formatUserName } from "@/lib/user-name";
import {
  consumeRateLimit,
  getClientIp,
  resetRateLimit,
} from "@/lib/rate-limit";

/*
 * Chyba pro překročený limit pokusů. Auth.js předá `code` klientovi
 * (výsledek signIn), takže přihlašovací stránka pozná, že nejde
 * o špatné heslo, a zobrazí jinou hlášku.
 */
class RateLimitedSignin extends CredentialsSignin {
  code = "rate_limited";
}

// Delší hodnoty nejsou platný e-mail; klíč počítadla tak zůstane krátký.
const MAX_EMAIL_KEY_LENGTH = 254;

/*
 * Bcrypt hash náhodného hesla se stejnou cenou (10) jako při registraci.
 * Když e-mail neexistuje, porovná se heslo s ním, takže odpověď trvá
 * stejně dlouho a z doby odezvy nejde poznat, zda je e-mail registrovaný.
 */
const DUMMY_PASSWORD_HASH =
  "$2b$10$nLYf3cBAb72posOmms/92eJAOnd89rIyLqZ/LGcQCPMTBxYvW9rAq";

export const { handlers, auth } = NextAuth({
  /*
   * Bez databázového adaptéru: přihlášení heslem ukládá session jen do
   * podepsané cookie (JWT) a uživatele si aplikace čte z databáze sama.
   */
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      /*
       * Vrácení null znamená neúspěšné přihlášení. Všechny důvody
       * (chybějící údaj, neznámý e-mail, špatné heslo) vypadají navenek
       * stejně, aby nešlo zjistit, které e-maily jsou registrované.
       */
      async authorize(credentials, request) {
        const email = credentials?.email;
        const password = credentials?.password;

        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const normalizedEmail = normalizeEmail(email);

        const emailKey = normalizedEmail.slice(0, MAX_EMAIL_KEY_LENGTH);

        /*
         * Limit se kontroluje před porovnáním hesla, takže zablokovaný
         * pokus heslo vůbec neověřuje. Platí pro každý e-mail, i pro
         * neregistrovaný, aby z něj nešlo poznat, které účty existují.
         */
        const isAllowed =
          consumeRateLimit("loginPerIp", getClientIp(request.headers))
            .allowed && consumeRateLimit("loginPerEmail", emailKey).allowed;

        if (!isAllowed) {
          throw new RateLimitedSignin();
        }

        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            password: true,
            sessionVersion: true,
          },
        });

        const isPasswordValid = await bcrypt.compare(
          password,
          user?.password ?? DUMMY_PASSWORD_HASH,
        );

        if (!user || !isPasswordValid) {
          return null;
        }

        // Po úspěšném přihlášení se neúspěšné pokusy k účtu zapomenou.
        resetRateLimit("loginPerEmail", emailKey);

        // Hash hesla nesmí opustit tuto funkci.
        return {
          id: user.id,
          email: user.email,
          name: formatUserName(user),
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // Přihlášení: do tokenu se uloží aktuální verze session.
      if (user) {
        token.id = user.id;
        token.sessionVersion = user.sessionVersion;

        return token;
      }

      /*
       * Každý další požadavek: JWT v cookie je podepsaný, ale server si
       * jinak nepamatuje, zda ještě platí. Proto se verze porovná
       * s databází. Po změně hesla se verze zvýší a starší přihlášení
       * přestanou platit. Neexistující uživatel (smazaný účet) také.
       * Vrácení null session zruší a Auth.js smaže cookie.
       */
      if (!token.id) {
        return null;
      }

      const currentUser = await prisma.user.findUnique({
        where: { id: token.id },
        select: { sessionVersion: true },
      });

      if (!currentUser || currentUser.sessionVersion !== token.sessionVersion) {
        return null;
      }

      return token;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id;
      }
      return session;
    },
  },
});
