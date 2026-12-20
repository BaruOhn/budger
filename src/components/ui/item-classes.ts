import { cn } from "@/lib/utils";

/*
 * Položky seznamů (rozhodnutí 27): klik kamkoli na kartu nebo řádek ji
 * otevře – detail, nebo okno úpravy. Ostatní akce jsou uvnitř, položka
 * nemá vlastní ikony akcí.
 *
 * Roztažený odkaz / tlačítko: neviditelná vrstva `after:` přes celou
 * položku (vnořené odkazy a tlačítka HTML nedovoluje). Položka musí mít
 * `relative` (u karty i `overflow-hidden`, aby obrys zaměření kopíroval
 * zaoblení).
 */
export const ITEM_STRETCHED_CLASS = cn(
  "after:absolute after:inset-0 after:z-0 after:content-['']",
  "focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus-ring",
);
