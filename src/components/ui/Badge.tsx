import type { ComponentPropsWithoutRef } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { TEXT } from "./typography";

export type BadgeTone = "neutral" | "primary" | "success" | "warning";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-surface-subtle text-foreground-muted",
  primary: "bg-primary-subtle text-primary",
  success: "bg-success-subtle text-success",
  warning: "bg-warning-subtle text-warning",
};

/*
 * Karta při najetí dostane `surface-hover`, stejnou barvu jako podklad
 * neutrálního a primárního odznaku. Aby odznak nesplynul, přepneme ho
 * na `badge-hover`.
 */
const CARD_HOVER_CLASSES: Partial<Record<BadgeTone, string>> = {
  neutral: "group-hover:bg-badge-hover",
  primary: "group-hover:bg-badge-hover group-hover:text-badge-hover-primary",
};

/**
 * Vykreslí odznak stavu, např. „Splněno“ nebo „Archivováno“, s volitelnou
 * ikonou před textem.
 */
export default function Badge({
  tone = "neutral",
  icon: Icon,
  insideHoverCard = false,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"span"> & {
  tone?: BadgeTone;
  icon?: LucideIcon;

  // Odznak v kartě se třídou `group`, která při najetí mění podklad.
  insideHoverCard?: boolean;
}) {
  return (
    <span
      className={cn(
        TEXT.caption,
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-bold transition-colors",
        TONE_CLASSES[tone],
        insideHoverCard && CARD_HOVER_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}
