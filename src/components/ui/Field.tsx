"use client";

import { useId, useMemo, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import {
  FIELD_HINT_CLASS,
  FIELD_LABEL_CLASS,
  FieldControlContext,
  type FieldControlContextValue,
} from "./form/field-control";
import { TEXT } from "@/components/ui/typography";

interface FieldProps {
  label: string;

  // Prvek pole: `TextInput`, `TextArea`, `Select`, `MoneyInput` nebo tlačítko výběru.
  children: ReactNode;

  // Pevné id prvku (jinak se vytvoří samo).
  htmlFor?: string;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;

  className?: string;
}

/**
 * Popisek, popis a chyba pole (MOD1f). Šedou plochu kreslí sám prvek
 * pole; `Field` mu přes kontext předá id (na něj ukazuje popisek),
 * odkaz na popis nebo chybu a stav chyby – formuláře je nepíšou ručně.
 */
export function Field({
  label,
  children,

  htmlFor,
  description,
  error,
  required = false,

  className,
}: FieldProps) {
  const generatedId = useId();

  const id = htmlFor ?? generatedId;

  const labelId = `${id}-label`;

  const descriptionId = `${id}-description`;

  const errorId = `${id}-error`;

  const hasError = Boolean(error);

  const describedBy = hasError
    ? errorId
    : description
      ? descriptionId
      : undefined;

  const control = useMemo<FieldControlContextValue>(
    () => ({ id, labelId, describedBy, invalid: hasError }),
    [id, labelId, describedBy, hasError],
  );

  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <label id={labelId} htmlFor={id} className={FIELD_LABEL_CLASS}>
        {label}

        {required && (
          <>
            {" "}
            <span aria-hidden="true" className="text-danger">
              *
            </span>
          </>
        )}
      </label>

      <FieldControlContext.Provider value={control}>
        {children}
      </FieldControlContext.Provider>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className={cn(TEXT.caption, "px-1 leading-relaxed text-danger")}
        >
          {error}
        </p>
      ) : (
        description && (
          <p id={descriptionId} className={cn("px-1", FIELD_HINT_CLASS)}>
            {description}
          </p>
        )
      )}
    </div>
  );
}
