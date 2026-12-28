import type { ReactNode } from "react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vykreslí nenápadný odstavec s uvedením autora, licence nebo zdroje,
 * odkazy v něm jsou `AttributionLink`.
 */
export default function Attribution({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        TEXT.caption,
        "text-center leading-relaxed text-foreground-disabled",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Vykreslí odkaz na cizí web, otevře se v novém okně. */
export function AttributionLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "underline underline-offset-2 transition-colors",
        "hover:text-foreground-muted focus-visible:rounded-small",
        FOCUS_RING.button,
      )}
    >
      {children}
    </a>
  );
}
