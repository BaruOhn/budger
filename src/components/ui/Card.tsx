import type { FormEventHandler, HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * Společný obal karty (rozhodnutí 19 – jednotné stavební prvky):
 * podklad `bg-surface`, zaoblení a vnitřní odsazení na jednom místě.
 * Seznamy s oddělovači řádků (`ul` + `divide-y`) karty nejsou.
 */

const PADDING = {
  // Obsahové karty: 20 px na mobilu, 24 px od tabletu.
  default: "p-5 md:p-6",

  // Dlaždice v mřížce (kategorie, štítky).
  compact: "p-4",

  // Odsazení si řeší obsah (např. odkaz přes celou dlaždici).
  none: "",
} as const;

/*
 * Barva karty podle významu (rozhodnuto 13. 12. 2026, ze stávající
 * palety): příjmy zeleně, výdaje růžově, spoření modře, tipy žlutě
 * (jako rada), hlavní číslo (bilance) fialově. Ostatní karty neutrální.
 * Na Přehledu je barevný jen tip – bilance a cíl spoření jsou neutrální
 * (rozhodnuto 14. 12. 2026); barvy souhrnu zůstávají v Historii.
 * Na všech odstínech má text kontrast aspoň 4,4 : 1.
 *
 * Barvy jsou jen ve světlém motivu – tmavý zůstává jednodušší a karty
 * jsou v něm neutrální (rozhodnutí platí v celé aplikaci). Řeší to
 * tokeny `--card-*` v `globals.css`, komponenty nic podmiňovat nemusí.
 */
const TONE = {
  default: { bg: "bg-surface", hover: "hover:bg-surface-hover" },
  primary: { bg: "bg-card-primary", hover: "hover:bg-card-primary-hover" },
  success: { bg: "bg-card-success", hover: "hover:bg-card-success-hover" },
  danger: { bg: "bg-card-danger", hover: "hover:bg-card-danger-hover" },
  info: { bg: "bg-card-info", hover: "hover:bg-card-info-hover" },
  attention: {
    bg: "bg-card-attention",
    hover: "hover:bg-card-attention-hover",
  },
} as const;

export type CardTone = keyof typeof TONE;

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "onSubmit"> {
  children: ReactNode;

  // Jen pro `as="form"` – obsluha dostane událost formuláře.
  onSubmit?: FormEventHandler<HTMLFormElement>;

  // Sémantický prvek obalu; formulář může být rovnou kartou.
  as?: "section" | "article" | "div" | "form";

  /*
   * `bleed`: karta sahá k pravému okraji stránky a je zaoblená jen
   * vlevo (pravidlo T1; když obsah dosáhne maxima 1280 px, i vpravo);
   * `full`: zaoblená dokola (mřížky, Přehled).
   */
  edge?: "full" | "bleed";

  padding?: keyof typeof PADDING;

  // Klikatelná dlaždice: při najetí zesvětlí.
  interactive?: boolean;

  // Barva podle významu (viz TONE), výchozí neutrální.
  tone?: CardTone;
}

export default function Card({
  children,
  as: Component = "section",
  edge = "full",
  padding = "default",
  interactive = false,
  tone = "default",
  className,
  onSubmit,
  ...props
}: CardProps) {
  return (
    <Component
      /*
       * Prvek se vybírá za běhu, TypeScript proto zná jen obecný
       * HTMLElement; událost odeslání ale vzniká jen u formuláře.
       */
      onSubmit={onSubmit as FormEventHandler<HTMLElement> | undefined}
      className={cn(
        TONE[tone].bg,
        edge === "bleed"
          ? "rounded-l-3xl @[90rem]/main:rounded-r-3xl"
          : "rounded-3xl",
        PADDING[padding],
        interactive && ["transition-colors", TONE[tone].hover],
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
