/*
 * Chyby rozpoznáváme jen podle vlastnosti `code`, ne podle třídy, aby modul
 * nezávisel na vygenerovaném Prisma klientovi a šel otestovat bez databáze.
 * Kódy: https://www.prisma.io/docs/orm/reference/error-reference
 */

/** Zjistí, zda má chyba Prismy daný kód. */
export function hasPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

/**
 * Zjistí, zda databáze zrušila transakci kvůli souběžnému zápisu nebo
 * zablokování (P2034). Takovou transakci stačí zopakovat.
 */
export function isWriteConflictError(error: unknown): boolean {
  return hasPrismaErrorCode(error, "P2034");
}

/**
 * Zjistí, zda zápis porušil unikátní omezení (P2002), např. dva štítky
 * stejného jména v jedné peněžence.
 */
export function isUniqueConstraintError(error: unknown): boolean {
  return hasPrismaErrorCode(error, "P2002");
}

/**
 * Zjistí, zda zápis porušil cizí klíč (P2003). Nastane, když odkazovaný
 * záznam mezitím smazal souběžný požadavek, nebo když mazaný záznam ještě
 * něco používá.
 */
export function isForeignKeyConstraintError(error: unknown): boolean {
  return hasPrismaErrorCode(error, "P2003");
}

export const MAX_WRITE_CONFLICT_ATTEMPTS = 3;

/**
 * Spustí operaci a při konfliktu zápisu (P2034) ji zopakuje, nejvýše
 * `maxAttempts`krát. Jiné chyby vyhodí hned.
 */
export async function retryOnWriteConflict<T>(
  operation: () => Promise<T>,
  maxAttempts = MAX_WRITE_CONFLICT_ATTEMPTS,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (!isWriteConflictError(error) || attempt >= maxAttempts) {
        throw error;
      }
    }
  }
}
