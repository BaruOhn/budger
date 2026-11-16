import bcrypt from "bcryptjs";

import { ActionError } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import {
  consumeRateLimit,
  rateLimitMessage,
  resetRateLimit,
} from "@/lib/rate-limit";

/*
 * Serverové funkce pro práci s heslem. Jsou oddělené od validation.ts,
 * protože ten importují i komponenty v prohlížeči a bcrypt ani Prisma
 * do prohlížeče nepatří.
 */

// Cena bcryptu: 2^10 opakování, při každém zvýšení o 1 se doba zdvojnásobí.
const BCRYPT_COST = 10;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

/**
 * Ověří současné heslo přihlášeného uživatele před citlivou akcí
 * (změna e-mailu, změna hesla, smazání účtu). Kdo se dostane
 * k odemčenému počítači, bez hesla účet nepřevezme ani nesmaže.
 *
 * Počet pokusů je omezený, jinak by tudy šlo heslo hádat bez limitu,
 * který platí pro přihlášení.
 */
export async function verifyCurrentPassword(
  userId: string,
  value: unknown,
): Promise<void> {
  const rateLimit = consumeRateLimit("passwordCheckPerUser", userId);

  if (!rateLimit.allowed) {
    throw new ActionError(rateLimitMessage(rateLimit.retryAfterSeconds));
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });

  const isValid =
    typeof value === "string" &&
    value.length > 0 &&
    user !== null &&
    (await bcrypt.compare(value, user.password));

  if (!isValid) {
    throw new ActionError("Současné heslo není správné.");
  }

  resetRateLimit("passwordCheckPerUser", userId);
}
