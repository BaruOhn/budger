import { ActionError } from "@/lib/action-result";

/*
 * Společná pravidla pro e-mail a heslo. Používá je registrace,
 * přihlášení, obnova hesla i úprava profilu, aby se e-mail všude
 * ukládal a hledal ve stejném tvaru a heslo mělo všude stejné limity.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Maximální délka e-mailové adresy podle RFC 5321.
const EMAIL_MAX_LENGTH = 254;

export const PASSWORD_MIN_LENGTH = 8;

/*
 * Bcrypt zpracuje jen prvních 72 bajtů hesla a zbytek tiše ignoruje.
 * Delší heslo proto odmítneme, aby se nepletlo s jiným se stejným začátkem.
 */
const PASSWORD_MAX_BYTES = 72;

/**
 * Sjednotí zápis e-mailu, aby `Jana@Example.cz` a `jana@example.cz`
 * byly jeden a tentýž účet.
 */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Vrací normalizovaný e-mail, nebo vyhodí `ActionError`.
 */
export function parseEmail(value: FormDataEntryValue | null): string {
  const email = typeof value === "string" ? normalizeEmail(value) : "";

  if (
    email.length === 0 ||
    email.length > EMAIL_MAX_LENGTH ||
    !EMAIL_PATTERN.test(email)
  ) {
    throw new ActionError("Zadejte platnou e-mailovou adresu.");
  }

  return email;
}

/**
 * Ověří nové heslo (registrace, obnova). Při přihlášení se nepoužívá,
 * aby se mohli přihlásit i uživatelé se starším, kratším heslem.
 */
export function parseNewPassword(value: FormDataEntryValue | null): string {
  const password = typeof value === "string" ? value : "";

  if (password.length < PASSWORD_MIN_LENGTH) {
    throw new ActionError(
      `Heslo musí mít alespoň ${PASSWORD_MIN_LENGTH} znaků.`,
    );
  }

  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    throw new ActionError("Heslo je příliš dlouhé.");
  }

  return password;
}
