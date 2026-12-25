import { ActionError } from "@/lib/action-result";

/*
 * Společná pravidla pro e-mail, heslo a jméno. Používá je registrace,
 * přihlášení, obnova hesla i úprava profilu, aby se e-mail všude
 * ukládal a hledal ve stejném tvaru a heslo mělo všude stejné limity.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Nejdelší možná e-mailová adresa podle RFC 5321.
export const EMAIL_MAX_LENGTH = 254;

export const PASSWORD_MIN_LENGTH = 8;

/*
 * Bcrypt zpracuje jen prvních 72 bajtů hesla a zbytek tiše ignoruje.
 * Delší heslo proto odmítneme, aby se nepletlo s jiným se stejným začátkem.
 */
const PASSWORD_MAX_BYTES = 72;

export const NAME_MAX_LENGTH = 80;

/**
 * Sjednotí zápis e-mailu, aby `Jana@Example.cz` a `jana@example.cz`
 * byly jeden a tentýž účet.
 */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Vrátí normalizovaný e-mail.
 *
 * @throws {ActionError} Když e-mail chybí nebo nemá platný tvar.
 */
export function parseEmail(value: FormDataEntryValue | null): string {
  const email = typeof value === "string" ? normalizeEmail(value) : "";

  if (
    email.length === 0 ||
    email.length > EMAIL_MAX_LENGTH ||
    !EMAIL_PATTERN.test(email)
  ) {
    throw new ActionError("Zadej platnou e-mailovou adresu.");
  }

  return email;
}

/**
 * Ověří nové heslo při registraci, obnově a změně hesla.
 *
 * Při přihlášení ho nepoužíváme, aby se mohli přihlásit i uživatelé se
 * starším, kratším heslem.
 *
 * @throws {ActionError} Když je heslo krátké nebo delší než 72 bajtů.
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

/**
 * Vrátí jméno nebo příjmení se sjednocenými mezerami.
 *
 * Obojí je volitelné; prázdná hodnota je `null` a aplikace pak místo
 * jména ukáže e-mail.
 *
 * @throws {ActionError} Když je delší než `NAME_MAX_LENGTH`.
 */
export function parseOptionalName(
  value: FormDataEntryValue | null | undefined,
  label: "Jméno" | "Příjmení",
): string | null {
  const name =
    typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";

  if (name.length > NAME_MAX_LENGTH) {
    throw new ActionError(`${label} může mít nejvýš ${NAME_MAX_LENGTH} znaků.`);
  }

  return name || null;
}
