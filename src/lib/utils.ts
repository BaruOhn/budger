import { type ClassNameValue, extendTailwindMerge } from "tailwind-merge";

/*
 * Knihovně doplňujeme vlastní jména z `globals.css`, protože zná jen
 * výchozí stupnice Tailwindu (jinak by nepoznala, že `rounded-surface`
 * a `rounded-inner` nastavují totéž, a nechala by v řetězci obě třídy).
 */
const mergeClasses = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["surface", "inner", "small", "blob", "bleed"],
      shadow: ["raised", "floating", "overlay", "bar"],
    },
  },
});

/**
 * Spojí třídy Tailwindu do jednoho řetězce; z tříd pro stejnou vlastnost
 * nechá tu pozdější (`px-4 px-2` → `px-2`).
 *
 * Prázdné hodnoty přeskočí, takže můžeme psát
 * `cn("p-2", isActive && "bg-primary")`.
 */
export function cn(...inputs: ClassNameValue[]): string {
  return mergeClasses(...inputs);
}
