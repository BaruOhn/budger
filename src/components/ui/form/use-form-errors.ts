"use client";

import { useState } from "react";

import {
  clearFieldErrors,
  hasFieldError,
  type FieldErrors,
} from "./form-errors";

/**
 * Drží chyby polí formuláře. `showErrors` při odeslání nahradí všechny chyby
 * a vrátí, jestli nějaká je, `clearErrors` při psaní smaže chyby změněných
 * polí. První pole s chybou zaměří `FormModal`.
 *
 * @param clearServerError Smaže i chybu z posledního uložení, po úpravě
 * formuláře už nemusí platit.
 */
export function useFormErrors<Field extends string>(
  clearServerError?: () => void,
) {
  const [errors, setErrors] = useState<FieldErrors<Field>>({});

  const showErrors = (nextErrors: FieldErrors<Field>): boolean => {
    setErrors(nextErrors);
    clearServerError?.();

    return hasFieldError(nextErrors);
  };

  const clearErrors = (fields: readonly Field[]) => {
    setErrors((current) => clearFieldErrors(current, fields));
    clearServerError?.();
  };

  return { errors, showErrors, clearErrors };
}
