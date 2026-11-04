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
          select: { id: true, email: true, name: true, password: true },
        });

        const isPasswordValid = await bcrypt.compare(
          password,
          user?.password ?? DUMMY_PASSWORD_HASH,
        );

        if (!user || !isPasswordValid) {
          return null;
        }

        // Hash hesla nesmí opustit tuto funkci.
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
