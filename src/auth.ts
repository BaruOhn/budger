import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { normalizeEmail } from "@/features/auth/validation";

/*
 * Bcrypt hash náhodného hesla se stejnou cenou (10) jako při registraci.
 * Když e-mail neexistuje, porovná se heslo s ním, takže odpověď trvá
 * stejně dlouho a z doby odezvy nejde poznat, zda je e-mail registrovaný.
 */
const DUMMY_PASSWORD_HASH =
  "$2b$10$nLYf3cBAb72posOmms/92eJAOnd89rIyLqZ/LGcQCPMTBxYvW9rAq";

export const { handlers, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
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
      async authorize(credentials) {
        const email = credentials?.email;
        const password = credentials?.password;

        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: normalizeEmail(email) },
          select: {
            id: true,
            email: true,
            name: true,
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

        // Hash hesla nesmí opustit tuto funkci.
        return {
          id: user.id,
          email: user.email,
          name: user.name,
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
