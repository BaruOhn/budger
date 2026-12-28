import { FOCUS_RING } from "@/components/ui/focus-ring";
import { cn } from "@/lib/utils";

/*
 * Rámeček seznamu, jehož řádky dělí linka. Sahá k pravému okraji stránky
 * a řádkům předá zaoblení rohů.
 */
export const LIST_FRAME_CLASS =
  "list-corners divide-y divide-border overflow-hidden rounded-bleed bg-surface";

/*
 * Klik kamkoli na položku seznamu ji otevře. Odkaz roztáhneme přes celou
 * položku neviditelnou vrstvou `after:`, protože vnořené odkazy HTML
 * nedovoluje. Položka musí mít `relative`.
 *
 * Rohy vrstvy, a tím i čáry zaměření, jsou zaoblené jako karta. Řádku je
 * určí rámeček seznamu `LIST_FRAME_CLASS`.
 */
export const ITEM_STRETCHED_CLASS = cn(
  "after:absolute after:inset-0 after:z-0 after:content-['']",
  "after:rounded-[var(--item-radius,var(--radius-surface))]",
  FOCUS_RING.stretched,
);
