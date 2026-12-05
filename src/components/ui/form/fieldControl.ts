"use client";

import { createContext, useContext, type AriaAttributes } from "react";

import { cn } from "@/lib/utils";

/*
 * Pole formuláře (MOD1f): `Field` dodá popisek, popis a chybu, prvek pole
 * (`TextInput`, `TextArea`, `Select`, `MoneyInput`, tlačítko výběru) je sám
 * šedou plochou. Propojení (id, popis, chyba) předává `Field` přes kontext,
 * formuláře ho nepíšou ručně.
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
 * Atributy pro prvek pole: `id` (na něj ukazuje popisek), popis nebo
 * chybu a stav chyby. Hodnoty předané přímo prvku mají přednost.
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

/** Popisek pole – pro prvky, které jméno berou přes `aria-labelledby`. */
export function useFieldLabelId() {
  return useContext(FieldControlContext)?.labelId;
}

// Společný vzhled šedé plochy pole.
const FIELD_SURFACE_BASE = cn(
  "min-h-16 w-full min-w-0 rounded-3xl bg-surface-subtle px-4",
  "font-bold text-foreground",
  "transition-[background-color,box-shadow]",
  "disabled:cursor-not-allowed disabled:opacity-60",
);

/*
 * Plocha, která je sama prvkem (input, select, textarea, tlačítko).
 * Ring se kreslí dovnitř, takže ho posouvaný obsah okna neořízne.
 */
export const FIELD_SURFACE_CLASS_NAME = cn(
  FIELD_SURFACE_BASE,
  "outline-none placeholder:text-foreground-disabled",
  "focus:bg-surface focus:ring-2 focus:ring-inset focus:ring-focus-ring/60",
  "aria-[invalid=true]:bg-danger-subtle/40 aria-[invalid=true]:focus:ring-danger/70",
);

/*
 * Plocha s prvkem uvnitř (částka s „Kč“): zaměření a chybu přebírá
 * od pole uvnitř.
 */
export const FIELD_SURFACE_WITHIN_CLASS_NAME = cn(
  FIELD_SURFACE_BASE,
  "has-disabled:cursor-not-allowed has-disabled:opacity-60",
  "focus-within:bg-surface focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus-ring/60",
  "has-[[aria-invalid=true]]:bg-danger-subtle/40 has-[[aria-invalid=true]]:focus-within:ring-danger/70",
);
