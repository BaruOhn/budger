// Chyby formuláře podle názvu pole. `null` je pole bez chyby.
export type FieldErrors<Field extends string> = Partial<
  Record<Field, string | null>
>;

/** Zjistí, jestli má chybu aspoň jedno pole. */
export function hasFieldError(errors: FieldErrors<string>): boolean {
  return Object.values(errors).some(Boolean);
}

/**
 * Vrátí chyby formuláře bez chyb vyjmenovaných polí. Když není co mazat,
 * vrátí stejný objekt, aby React okno zbytečně nevykresloval.
 */
export function clearFieldErrors<Field extends string>(
  errors: FieldErrors<Field>,
  fields: readonly Field[],
): FieldErrors<Field> {
  if (fields.every((field) => !errors[field])) {
    return errors;
  }

  const cleared = { ...errors };

  for (const field of fields) {
    delete cleared[field];
  }

  return cleared;
}
