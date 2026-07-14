import {
  MoreVertical,
} from "lucide-react";

import type {
  Category,
} from "../types";

import CategoryIcon from "./CategoryIcon";

export default function CategoryCard({
  category,
  onEdit,
}: {
  category: Category;
  onEdit: (
    category: Category,
  ) => void;
}) {
  return (
    <article
      className="
        group
        flex min-h-36
        flex-col justify-between
        rounded-3xl
        bg-surface
        p-4
        transition-colors
        hover:bg-surface-hover
      "
    >
      <div className="flex items-start justify-between gap-3">
        <CategoryIcon
          icon={category.icon}
          color={category.color}
          size={42}
        />

        <button
          type="button"
          onClick={() =>
            onEdit(category)
          }
          className="
            flex size-9 shrink-0
            items-center justify-center
            rounded-2xl
            text-foreground-muted
            transition-colors
            hover:bg-primary-subtle
            hover:text-primary
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-primary/40
          "
          aria-label={`Upravit kategorii ${category.name}`}
        >
          <MoreVertical
            size={18}
            aria-hidden
          />
        </button>
      </div>

      <p
        className="
          mt-5
          wrap-break-word
          text-base font-bold
          text-foreground
        "
      >
        {category.name}
      </p>
    </article>
  );
}