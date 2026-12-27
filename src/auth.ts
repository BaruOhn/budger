import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { normalizeEmail } from "@/features/auth/validation";
import { prisma } from "@/lib/prisma";
import {
  consumeRateLimit,
  getClientIp,
  resetRateLimit,
} from "@/lib/rate-limit";
import { formatUserName } from "@/lib/user-name";

/*
 * Při neúspěšném přihlášení klientovi nepošleme text chyby, jen její
 * vlastnost `code` (odlišuje překročený limit od špatného hesla),
 * aby přihlašovací stránka ukázala správnou hlášku.
 */
class RateLimitedSignin extends CredentialsSignin {
  code = "rate_limited";
}

// Delší hodnoty nejsou platný e-mail; klíč počítadla tak zůstane krátký.
const MAX_EMAIL_KEY_LENGTH = 254;

/*
 * Náhodný hash se stejnou cenou jako při registraci. U neznámého
 * e-mailu heslo porovnáme s ním, aby odpověď trvala stejně dlouho
 * (brání odhadu, které e-maily jsou registrované).
 */
const DUMMY_PASSWORD_HASH =
  "$2b$10$nLYf3cBAb72posOmms/92eJAOnd89rIyLqZ/LGcQCPMTBxYvW9rAq";

export const { handlers, auth } = NextAuth({
  // Přihlášení heslem nepotřebuje databázový adaptér; session je jen
  // v podepsané cookie.
  session: { strategy: "jwt" },
  pages: { signIn: "/prihlaseni" },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      // Všechny důvody neúspěchu vrací stejné `null`, aby nešlo zjistit,
      // které e-maily jsou registrované.
      async authorize(credentials, request) {
        const email = credentials?.email;
        const password = credentials?.password;

        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const normalizedEmail = normalizeEmail(email);

        const emailKey = normalizedEmail.slice(0, MAX_EMAIL_KEY_LENGTH);

        /*
         * Limit kontrolujeme před porovnáním hesla, aby zablokovaný pokus
         * heslo vůbec neověřoval. Platí i pro neregistrovaný e-mail.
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

        // Uživatel, který se jednou spletl, nemá zůstat blízko blokace.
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
      if (user) {
        token.id = user.id;
        token.sessionVersion = user.sessionVersion;

        return token;
      }

      /*
       * Podepsanou cookie server sám zrušit neumí, proto verzi session
       * porovnáme s databází (po změně hesla nebo smazání účtu tak starší
       * přihlášení přestanou platit a `null` cookie smaže).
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
