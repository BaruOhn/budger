import { FOCUS_RING } from "@/components/ui/focus-ring";
import { cn } from "@/lib/utils";

/*
 * Klik kamkoli na položku seznamu ji otevře. Odkaz roztáhneme přes celou
 * položku neviditelnou vrstvou `after:`, protože vnořené odkazy HTML
 * nedovoluje. Položka musí mít `relative` (karta i `overflow-hidden`,
 * aby obrys zaměření kopíroval zaoblení).
 */
export const ITEM_STRETCHED_CLASS = cn(
  "after:absolute after:inset-0 after:z-0 after:content-['']",
  FOCUS_RING.stretched,
);
