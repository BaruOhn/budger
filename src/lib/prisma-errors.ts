/*
 * Rozpoznání chyb Prismy podle kódu.
 *
 * Kontroluje se jen vlastnost `code`, ne třída chyby: modul tak nezávisí
 * na vygenerovaném Prisma klientovi a jde otestovat bez databáze.
 * Kódy: https://www.prisma.io/docs/orm/reference/error-reference
 */

export function hasPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

/**
 * P2034: databáze zrušila transakci kvůli souběžnému zápisu
 * (konflikt při serializovatelné izolaci). Stačí ji zopakovat.
 */
export function isWriteConflictError(error: unknown): boolean {
  return hasPrismaErrorCode(error, "P2034");
}

/**
 * P2002: porušení unikátního omezení (např. dva štítky
 * stejného jména v jedné peněžence).
 */
export function isUniqueConstraintError(error: unknown): boolean {
  return hasPrismaErrorCode(error, "P2002");
}

export const MAX_WRITE_CONFLICT_ATTEMPTS = 3;

/**
 * Spustí operaci a při konfliktu zápisu (P2034) ji zkusí znovu,
 * nejvýše `maxAttempts`krát. Jiné chyby se předají hned.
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
