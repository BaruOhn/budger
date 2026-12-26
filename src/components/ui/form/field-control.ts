"use client";

import { createContext, useContext, type AriaAttributes } from "react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/*
 * `Field` předává prvku pole id, popis a stav chyby přes kontext, aby je
 * formuláře nemusely propojovat ručně.
 */
export interface FieldControlContextValue {
  id: string;
  labelId: string;
  describedBy?: string;
  invalid: boolean;
}

export const FieldControlContext =
  createContext<FieldControlContextValue | null>(null);

/**
 * Vrátí atributy prvku pole z nejbližšího `Field`; hodnoty předané přímo
 * prvku mají přednost.
 */
export function useFieldControlProps(own: {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
}) {
  const field = useContext(FieldControlContext);

  return {
    id: own.id ?? field?.id,
    "aria-describedby": own["aria-describedby"] ?? field?.describedBy,
    "aria-invalid": own["aria-invalid"] ?? (field?.invalid || undefined),
  };
}

/**
 * Zaměří pole s chybou. Počkáme na vykreslení hlášky, aby ji čtečka
 * přečetla spolu s polem.
 */
export function focusFieldAfterRender(id: string): void {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.focus();
  });
}

/** Vrátí id popisku pole pro prvky pojmenované přes `aria-labelledby`. */
export function useFieldLabelId() {
  return useContext(FieldControlContext)?.labelId;
}

// Jedna sada písma pro všechny formuláře; výjimkou je jen velká částka.
export const FIELD_LABEL_CLASS = cn(TEXT.strong, "block text-foreground-muted");

export const FIELD_VALUE_CLASS = cn(TEXT.field, "text-foreground");

export const FIELD_HINT_CLASS = cn(TEXT.caption, "leading-relaxed");

const FIELD_SURFACE_BASE = cn(
  "min-h-16 w-full min-w-0 rounded-surface bg-surface-subtle px-4",
  FIELD_VALUE_CLASS,
  "transition-[background-color,box-shadow]",
  "disabled:cursor-not-allowed disabled:opacity-60",
);

export const FIELD_SURFACE_CLASS_NAME = cn(
  FIELD_SURFACE_BASE,
  "outline-none placeholder:text-foreground-disabled",
  "focus:ring-2 focus:ring-inset focus:ring-focus-ring/60",
  "aria-[invalid=true]:bg-danger-subtle/40 aria-[invalid=true]:focus:ring-danger/70",
  // Tlačítko nesmí mít `aria-invalid`, chybu u něj značí `data-invalid`.
  "data-[invalid=true]:bg-danger-subtle/40 data-[invalid=true]:focus:ring-danger/70",
);

// Plocha s prvkem uvnitř (částka s „Kč“) přebírá zaměření a chybu od pole.
export const FIELD_SURFACE_WITHIN_CLASS_NAME = cn(
  FIELD_SURFACE_BASE,
  "has-disabled:cursor-not-allowed has-disabled:opacity-60",
  "focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus-ring/60",
  "has-[[aria-invalid=true]]:bg-danger-subtle/40 has-[[aria-invalid=true]]:focus-within:ring-danger/70",
);
