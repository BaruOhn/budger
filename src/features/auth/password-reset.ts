import { createHash, randomBytes, timingSafeEqual } from "crypto";

import { prisma } from "@/lib/prisma";

export const PASSWORD_RESET_TOKEN_TTL_MINUTES = 15;

const KEY_BYTES = 32;

function hashKey(key: string): Buffer {
  return createHash("sha256").update(key).digest();
}

export interface PasswordResetLink {
  id: string;
  key: string;
}

// Odstup dvou žádostí jednoho uživatele, aby nešlo zahltit jeho schránku.
const REQUEST_COOLDOWN_SECONDS = 60;

/**
 * Vytvoří nový odkaz a zneplatní všechny předchozí odkazy uživatele.
 * Zároveň uklidí prošlé odkazy ostatních uživatelů.
 *
 * @returns `null`, pokud uživatel o odkaz žádal před méně než minutou;
 * nový odkaz se pak nevytvoří ani neodešle.
 */
export async function createPasswordResetToken(
  userId: string,
): Promise<PasswordResetLink | null> {
  const now = new Date();

  const recentToken = await prisma.passwordResetToken.findFirst({
    where: {
      userId,
      createdAt: {
        gt: new Date(now.getTime() - REQUEST_COOLDOWN_SECONDS * 1000),
      },
    },
    select: { id: true },
  });

  if (recentToken) {
    return null;
  }

  const key = randomBytes(KEY_BYTES).toString("base64url");

  const expiresAt = new Date(
    now.getTime() + PASSWORD_RESET_TOKEN_TTL_MINUTES * 60 * 1000,
  );

  const [, token] = await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({
      where: { OR: [{ userId }, { expiresAt: { lt: now } }] },
    }),

    prisma.passwordResetToken.create({
      data: { userId, keyHash: hashKey(key).toString("hex"), expiresAt },
      select: { id: true },
    }),
  ]);

  return { id: token.id, key };
}

/**
 * Vrátí odkaz, pokud existuje, klíč sedí a ještě nevypršel.
 *
 * @returns `null` pro neplatný odkaz.
 */
export async function findValidPasswordResetToken(
  id: unknown,
  key: unknown,
): Promise<{ id: string; userId: string } | null> {
  if (typeof id !== "string" || typeof key !== "string" || !id || !key) {
    return null;
  }

  const token = await prisma.passwordResetToken.findUnique({
    where: { id },
    select: { id: true, userId: true, keyHash: true, expiresAt: true },
  });

  if (!token || token.expiresAt <= new Date()) {
    return null;
  }

  // Porovnáváme vždy celé hashe, aby z doby odpovědi nešlo klíč uhodnout.
  const storedHash = Buffer.from(token.keyHash, "hex");
  const isKeyValid = timingSafeEqual(storedHash, hashKey(key));

  return isKeyValid ? { id: token.id, userId: token.userId } : null;
}
