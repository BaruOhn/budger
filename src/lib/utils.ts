import { type ClassNameValue, extendTailwindMerge } from "tailwind-merge";

/*
 * Vlastní jména zaoblení a stínů z `globals.css`. Bez nich by knihovna
 * nepoznala, že `rounded-surface` a `rounded-inner` řeší totéž, a nechala
 * by v řetězci obě třídy.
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
 * Spojí Tailwind třídy do jednoho řetězce a vyřeší konflikty:
 * z tříd pro tutéž vlastnost zůstane ta pozdější (`px-4 px-2` → `px-2`).
 *
 * Přijímá řetězce, pole řetězců a „prázdné“ hodnoty (`false`, `null`,
 * `undefined`), které přeskočí. Díky tomu jde psát
 * `cn("p-2", isActive && "bg-primary")`.
 */
export function cn(...inputs: ClassNameValue[]): string {
  return mergeClasses(...inputs);
}
