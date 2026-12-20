"use client";

import { createContext, useContext, type AriaAttributes } from "react";

import { TEXT } from "@/components/ui/typography";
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

/*
 * Písmo formulářů (jedna sada pro všechna okna a formuláře):
 * popisek pole, hodnota (pole, dlaždice, řádek s vypínačem) a nápověda.
 * Výjimkou je jen velká částka (`MoneyInput`).
 */
export const FIELD_LABEL_CLASS = cn(TEXT.strong, "block text-foreground-muted");

export const FIELD_VALUE_CLASS = cn(TEXT.field, "text-foreground");

export const FIELD_HINT_CLASS = cn(TEXT.caption, "leading-relaxed");

// Společný vzhled šedé plochy pole.
const FIELD_SURFACE_BASE = cn(
  "min-h-16 w-full min-w-0 rounded-surface bg-surface-subtle px-4",
  FIELD_VALUE_CLASS,
  "transition-[background-color,box-shadow]",
  "disabled:cursor-not-allowed disabled:opacity-60",
);

/*
 * Plocha, která je sama prvkem (input, select, textarea, tlačítko).
 * Ring se kreslí dovnitř, takže ho posouvaný obsah okna neořízne.
 * Při zaměření zůstává šedý podklad – světlejší `bg-surface` splýval
 * s pozadím okna, zaměření ukazuje jen obrys.
 */
export const FIELD_SURFACE_CLASS_NAME = cn(
  FIELD_SURFACE_BASE,
  "outline-none placeholder:text-foreground-disabled",
  "focus:ring-2 focus:ring-inset focus:ring-focus-ring/60",
  "aria-[invalid=true]:bg-danger-subtle/40 aria-[invalid=true]:focus:ring-danger/70",
);

/*
 * Plocha s prvkem uvnitř (částka s „Kč“): zaměření a chybu přebírá
 * od pole uvnitř.
 */
export const FIELD_SURFACE_WITHIN_CLASS_NAME = cn(
  FIELD_SURFACE_BASE,
  "has-disabled:cursor-not-allowed has-disabled:opacity-60",
  "focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus-ring/60",
  "has-[[aria-invalid=true]]:bg-danger-subtle/40 has-[[aria-invalid=true]]:focus-within:ring-danger/70",
);
