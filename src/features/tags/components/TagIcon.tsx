import { Tag } from "@solar-icons/react";

import { displayColor } from "@/lib/display-color";
import { cn } from "@/lib/utils";

/**
 * Ikona štítku v barvě štítku – stejný styl jako ikona kategorie
 * (`CategoryIcon`: sada Solar, dvoubarevná „BoldDuotone“), aby seznamy
 * štítků a kategorií v Nastavení vypadaly stejně.
 */
export default function TagIcon({
  color,
  size = 40,
  className,
}: {
  color: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        className,
      )}
      // Barva přes CSS `color` obalu (světlý motiv přes `light-dark()`).
      style={{ width: size, height: size, color: displayColor(color) }}
    >
      <Tag
        weight="BoldDuotone"
        size={size}
        color="currentColor"
        focusable="false"
        className="block shrink-0"
      />
    </span>
  );
}
