import { cn } from "@/lib/utils";

/*
 * Klik kamkoli na položku seznamu ji otevře. Odkaz roztáhneme přes celou
 * položku neviditelnou vrstvou `after:`, protože vnořené odkazy HTML
 * nedovoluje. Položka musí mít `relative` (karta i `overflow-hidden`,
 * aby obrys zaměření kopíroval zaoblení).
 */
export const ITEM_STRETCHED_CLASS = cn(
  "after:absolute after:inset-0 after:z-0 after:content-['']",
  "focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus-ring",
);
