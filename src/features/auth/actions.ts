"use server";

import { randomUUID } from "crypto";
import { sendPasswordResetEmail } from "./utils/mail";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ActionError, runAction } from "@/lib/action-result";

export async function registerUser(formData: FormData) {
  return runAction(async () => {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (!email || !password) {
      throw new ActionError("Vyplňte všechny údaje");
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      throw new ActionError("Uživatel s tímto emailem již existuje");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({ data: { email, password: hashedPassword } });
  });
}

/**
 * Vrací text potvrzení, který se zobrazí uživateli.
 */
export async function requestPasswordReset(formData: FormData) {
  return runAction(async () => {
    const email = formData.get("email") as string;

    if (!email) {
      throw new ActionError("E-mail je povinný.");
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.password) {
      return "Pokud e-mail existuje, odeslali jsme na něj odkaz pro obnovu.";
    }

    // Generování tokenu (platnost 1 hodina)
    const token = randomUUID();
    const expires = new Date(new Date().getTime() + 3600 * 1000);

    // Uložení do DB
    await prisma.passwordResetToken.deleteMany({ where: { email } });
    await prisma.passwordResetToken.create({ data: { email, token, expires } });

    // Odeslání e-mailu
    await sendPasswordResetEmail(email, token);

    return "Odkaz pro obnovu hesla byl odeslán.";
  });
}

/**
 * Vrací text potvrzení, který se zobrazí uživateli.
 */
export async function resetPassword(formData: FormData, token: string) {
  return runAction(async () => {
    const password = formData.get("password") as string;

    if (!password || password.length < 6) {
      throw new ActionError("Heslo musí mít alespoň 6 znaků.");
    }

    const existingToken = await prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!existingToken) {
      throw new ActionError("Neplatný token.");
    }

    if (new Date(existingToken.expires) < new Date()) {
      throw new ActionError("Platnost tokenu vypršela.");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { email: existingToken.email },
      data: { password: hashedPassword },
    });

    await prisma.passwordResetToken.delete({ where: { id: existingToken.id } });

    return "Heslo bylo úspěšně změněno. Můžete se přihlásit.";
  });
}
