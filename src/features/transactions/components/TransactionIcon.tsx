// src/features/transactions/components/TransactionIcon.tsx

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import type {
  CategoryIconId,
} from "@/features/categories/category-icon-preset";

interface TransactionIconProps {
  icon: CategoryIconId;
  color: string;
  size?: number;
  className?: string;
  label?: string;
}

export default function TransactionIcon({
  icon,
  color,
  size = 40,
  className,
  label,
}: TransactionIconProps) {
  return (
    <CategoryIcon
      icon={icon}
      color={color}
      size={size}
      className={className}
      label={label}
    />
  );
}