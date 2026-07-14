import {
  MoreVertical,
} from "lucide-react";

import type {
  Category,
} from "../types";

import CategoryIcon from "./CategoryIcon";

export default function CategoryRow({
  category,
  onEdit,
}: {
  category: Category;
  onEdit: (
    category: Category,
  ) => void;
}) {
  return (
    <div className="group flex items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-surface-hover md:px-6">
      <div className="flex min-w-0 items-center gap-4">
        <CategoryIcon
          icon={category.icon}
          color={category.color}
          size={38}
        />

        <span className="truncate text-base font-bold text-foreground">
          {category.name}
        </span>
      </div>

      <button
        type="button"
        onClick={() =>
          onEdit(category)
        }
        className="
          flex size-10 shrink-0
          items-center justify-center
          rounded-3xl
          text-foreground-muted
          transition-colors
          hover:bg-primary-subtle
          hover:text-primary
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-focus-ring
        "
        aria-label={`Upravit kategorii ${category.name}`}
      >
        <MoreVertical
          size={18}
          aria-hidden
        />
      </button>
    </div>
  );
}