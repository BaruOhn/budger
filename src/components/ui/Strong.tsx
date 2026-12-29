import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Vykreslí důležitou část věty tučně a barvou hlavního textu, okolní text
 * bývá tlumený. Jinou barvu nastaví `className`, např. `text-inherit`
 * v barevném upozornění.
 */
export default function Strong({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <strong className={cn("font-black text-foreground", className)}>
      {children}
    </strong>
  );
}
