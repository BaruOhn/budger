"use client";

import { useId, useMemo, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

import {
  FIELD_HINT_CLASS,
  FIELD_LABEL_CLASS,
  FieldControlContext,
  type FieldControlContextValue,
} from "./form/field-control";

interface FieldProps {
  label: string;

  children: ReactNode;

  htmlFor?: string;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;

  className?: string;
}

/**
 * Vykreslí popisek, popis a chybu pole. Prvku pole předá přes kontext `id` a stav
 * chyby, šedou plochu kreslí prvek sám.
 */
export default function Field({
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
