import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Vykreslí ikonu na barevné dlaždici, která uvozuje řádek, kartu nebo
 * hlášku. Je jen ozdobná, význam musí říct text vedle ní.
 *
 * @param className Jiná velikost nebo barva, výchozí je fialová 40 px.
 * @param style Jen pro barvu z databáze, kterou třídou zapsat nejde.
 */
export default function IconTile({
  icon: Icon,
  iconSize = 20,
  className,
  style,
}: {
  icon: LucideIcon;
  iconSize?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-inner bg-primary-subtle text-primary",
        className,
      )}
      style={style}
    >
      <Icon size={iconSize} />
    </span>
  );
}
