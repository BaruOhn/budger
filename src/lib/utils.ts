import { type ClassNameValue, twMerge } from "tailwind-merge";

/**
 * Spojí Tailwind třídy do jednoho řetězce a vyřeší konflikty:
 * z tříd pro tutéž vlastnost zůstane ta pozdější (`px-4 px-2` → `px-2`).
 *
 * Přijímá řetězce, pole řetězců a „prázdné“ hodnoty (`false`, `null`,
 * `undefined`), které přeskočí. Díky tomu jde psát
 * `cn("p-2", isActive && "bg-primary")`.
 */
export function cn(...inputs: ClassNameValue[]): string {
  return twMerge(...inputs);
}
