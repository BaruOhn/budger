import { displayColor } from "@/lib/display-color";
import { cn } from "@/lib/utils";

import type { CategoryIconId } from "../category-icon-preset";

import { CATEGORY_ICON_COMPONENTS } from "../category-icon-registry";

interface CategoryIconProps {
  icon: CategoryIconId;
  color?: string;
  size?: number;
  className?: string;
  iconClassName?: string;
  label?: string;
}

export default function CategoryIcon({
  icon,
  color = "currentColor",
  size = 40,
  className,
  iconClassName,
  label,
}: CategoryIconProps) {
  const Icon = CATEGORY_ICON_COMPONENTS[icon];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        className,
      )}
      /*
       * Barva jde přes CSS `color` obalu (ve světlém motivu tmavší
       * odstín přes `light-dark()`), ikona ji převezme jako currentColor.
       */
      style={{ width: size, height: size, color: displayColor(color) }}
    >
      <Icon
        weight="BoldDuotone"
        size={size}
        color="currentColor"
        alt={label}
        aria-hidden={label ? undefined : true}
        focusable="false"
        className={cn("block shrink-0", iconClassName)}
      />
    </span>
  );
}
