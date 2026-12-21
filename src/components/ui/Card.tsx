import type { HTMLAttributes, ReactNode, SubmitEventHandler } from "react";

import { cn } from "@/lib/utils";

const PADDING = {
  default: "p-5 md:p-6",
  // Dlaždice v mřížce (kategorie, štítky).
  compact: "p-4",
  // Samostatná karta uprostřed prázdné stránky (obnova hesla, pozvánka).
  spacious: "p-6 md:p-8",
  // Odsazení si řeší obsah (např. odkaz přes celou dlaždici).
  none: "",
} as const;

/*
 * Barva karty podle významu: příjmy zeleně, výdaje růžově, spoření modře,
 * tipy žlutě, bilance fialově (v historii). V tmavém motivu jsou karty neutrální.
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

  onSubmit?: SubmitEventHandler<HTMLFormElement>;

  as?: "section" | "article" | "div" | "form";

  // `bleed`: karta sahá k pravému okraji stránky a je zaoblená jen vlevo.
  edge?: "full" | "bleed";

  padding?: keyof typeof PADDING;

  interactive?: boolean;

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
      onSubmit={onSubmit as SubmitEventHandler<HTMLElement> | undefined}
      className={cn(
        TONE[tone].bg,
        edge === "bleed" ? "rounded-bleed" : "rounded-surface",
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
