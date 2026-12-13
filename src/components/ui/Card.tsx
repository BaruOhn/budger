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
}

export default function Card({
  children,
  as: Component = "section",
  edge = "full",
  padding = "default",
  interactive = false,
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
        "bg-surface",
        edge === "bleed"
          ? "rounded-l-3xl @[90rem]/main:rounded-r-3xl"
          : "rounded-3xl",
        PADDING[padding],
        interactive && "transition-colors hover:bg-surface-hover",
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
