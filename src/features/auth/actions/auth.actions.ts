// src/features/auth/actions/auth.actions.ts
"use server";

import { randomUUID } from "crypto";
import { sendPasswordResetEmail } from "../utils/mail";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function registerUser(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Vyplňte všechny údaje" };
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return { error: "Uživatel s tímto emailem již existuje" };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      }
    });

    return { success: true };
  } catch (error) {
    return { error: "Něco se pokazilo při registraci" };
  }
}

export const requestPasswordReset = async (formData: FormData) => {
  const email = formData.get("email") as string;

  if (!email) {
    return { error: "E-mail je povinný." };
  }

  // 1. Zkontrolujeme, zda uživatel existuje
  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user || !user.password) {
    // Z bezpečnostních důvodů vracíme úspěch i když uživatel neexistuje, 
    // aby nedocházelo k enumeraci e-mailů.
    return { success: "Pokud e-mail existuje, odeslali jsme na něj odkaz pro obnovu." };
  }

  // 2. Generování tokenu (platnost 1 hodina)
  const token = randomUUID();
  const expires = new Date(new Date().getTime() + 3600 * 1000);

  // 3. Uložení do DB (smažeme předchozí tokeny pro tento e-mail)
  await prisma.passwordResetToken.deleteMany({ where: { email } });
  await prisma.passwordResetToken.create({
    data: { email, token, expires },
  });

  // 4. Odeslání e-mailu
  await sendPasswordResetEmail(email, token);

  return { success: "Odkaz pro obnovu hesla byl odeslán." };
};

export const resetPassword = async (formData: FormData, token: string) => {
  const password = formData.get("password") as string;

  if (!password || password.length < 6) {
    return { error: "Heslo musí mít alespoň 6 znaků." };
  }

  // 1. Ověření tokenu
  const existingToken = await prisma.passwordResetToken.findUnique({
    where: { token },
  });

  if (!existingToken) {
    return { error: "Neplatný token." };
  }

  if (new Date(existingToken.expires) < new Date()) {
    return { error: "Platnost tokenu vypršela." };
  }

  // 2. Hashování nového hesla a uložení
  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.update({
    where: { email: existingToken.email },
    data: { password: hashedPassword },
  });

  // 3. Smazání použitého tokenu
  await prisma.passwordResetToken.delete({
    where: { id: existingToken.id },
  });

  return { success: "Heslo bylo úspěšně změněno. Můžete se přihlásit." };
};