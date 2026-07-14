// src/features/categories/components/CategoryIcon.tsx

import { cn } from "@/lib/utils";

import type {
  CategoryIconId,
} from "../category-icon-preset";

import {
  getCategoryIconComponent,
} from "../category-icon-registry";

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
  const Icon =
    getCategoryIconComponent(icon);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        className,
      )}
      style={{
        width: size,
        height: size,
      }}
    >
      <Icon
        weight="BoldDuotone"
        size={size}
        color={color}
        alt={label}
        aria-hidden={
          label ? undefined : true
        }
        focusable="false"
        className={cn(
          "block shrink-0",
          iconClassName,
        )}
      />
    </span>
  );
}