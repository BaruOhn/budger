"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { isMailConfigured, sendPasswordResetEmail } from "./utils/mail";
import {
  createPasswordResetToken,
  findValidPasswordResetToken,
} from "./password-reset";
import { hashPassword } from "./password";
import { prisma } from "@/lib/prisma";
import { ActionError, runAction } from "@/lib/action-result";
import {
  consumeRateLimit,
  getClientIp,
  rateLimitMessage,
  type RateLimitName,
} from "@/lib/rate-limit";
import { parseEmail, parseNewPassword, parseOptionalName } from "./validation";

/*
 * Tyto akce volá nepřihlášený návštěvník, proto se pokusy počítají
 * podle IP adresy. Volá se až po validaci vstupu, aby se překlep ve
 * formuláři do limitu nepočítal.
 */
async function enforceIpRateLimit(name: RateLimitName): Promise<void> {
  const result = consumeRateLimit(name, getClientIp(await headers()));

  if (!result.allowed) {
    throw new ActionError(rateLimitMessage(result.retryAfterSeconds));
  }
}

export async function registerUser(formData: FormData) {
  return runAction(async () => {
    const email = parseEmail(formData.get("email"));
    const password = parseNewPassword(formData.get("password"));

    // Jméno a příjmení jsou volitelné (MOD1d), bez nich se zobrazí e-mail.
    const firstName = parseOptionalName(formData.get("firstName"), "Jméno");
    const lastName = parseOptionalName(formData.get("lastName"), "Příjmení");

    await enforceIpRateLimit("registerPerIp");

    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      throw new ActionError(
        "Účet s tímto e-mailem už existuje. Přihlas se, nebo použij jiný.",
      );
    }

    const hashedPassword = await hashPassword(password);

    await prisma.user.create({
      data: { email, password: hashedPassword, firstName, lastName },
    });
  });
}

const PASSWORD_RESET_REQUESTED_MESSAGE =
  "Pokud je e-mail registrovaný, poslali jsme na něj odkaz pro obnovu hesla.";

const INVALID_RESET_LINK_MESSAGE =
  "Odkaz pro obnovu hesla je neplatný nebo vypršel. Požádej o nový.";

/**
 * Vrací text potvrzení, který se zobrazí uživateli.
 *
 * Odpověď je pro registrovaný i neznámý e-mail stejná a trvá stejně dlouho
 */
export async function requestPasswordReset(formData: FormData) {
  return runAction(async () => {
    // Stejně pro každý e-mail, takže neprozradí, zda je registrovaný.
    if (!isMailConfigured()) {
      throw new ActionError(
        "Obnova hesla teď nefunguje, odesílání e-mailů není nastavené. Obrať se na správce aplikace.",
      );
    }

    const email = parseEmail(formData.get("email"));

    await enforceIpRateLimit("passwordResetPerIp");

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (user) {
      after(async () => {
        try {
          const link = await createPasswordResetToken(user.id);

          /*
           * Bez odkazu (opakovaná žádost do minuty) se nic neodešle.
           * Uživatel přesto vidí stejnou hlášku, aby nešlo nic poznat.
           */
          if (link) {
            await sendPasswordResetEmail(email, link);
          }
        } catch (error) {
          console.error("[PASSWORD_RESET]", error);
        }
      });
    }

    return PASSWORD_RESET_REQUESTED_MESSAGE;
  });
}

/**
 * Vrací text potvrzení, který se zobrazí uživateli.
 */
export async function resetPassword(formData: FormData) {
  return runAction(async () => {
    const token = await findValidPasswordResetToken(
      formData.get("id"),
      formData.get("key"),
    );

    if (!token) {
      throw new ActionError(INVALID_RESET_LINK_MESSAGE);
    }

    const password = parseNewPassword(formData.get("password"));

    const hashedPassword = await hashPassword(password);

    await prisma.$transaction(async (tx) => {
      /*
       * Smazání řádku slouží jako „zabrání“ odkazu. Když se formulář
       * odešle dvakrát současně, řádek smaže jen jeden požadavek
       * a druhý skončí chybou, takže odkaz jde použít opravdu jednou.
       */
      const { count } = await tx.passwordResetToken.deleteMany({
        where: { id: token.id, expiresAt: { gt: new Date() } },
      });

      if (count === 0) {
        throw new ActionError(INVALID_RESET_LINK_MESSAGE);
      }

      await tx.user.update({
        where: { id: token.userId },
        data: {
          password: hashedPassword,

          // Odhlásí všechna zařízení, kde byl uživatel přihlášený.
          sessionVersion: { increment: 1 },
        },
      });

      // Po změně hesla neplatí ani ostatní odkazy uživatele.
      await tx.passwordResetToken.deleteMany({
        where: { userId: token.userId },
      });
    });

    return "Heslo je změněné. Můžeš se přihlásit.";
  });
}
