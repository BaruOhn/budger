import { Edit2, RotateCcw, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { describeCategoryUsage } from "../categoryUsage";
import type { Category } from "../types";

import CategoryIcon from "./CategoryIcon";

export default function CategoryCard({
  category,
  onEdit,
  onDelete,
  onRestore,
  isDeletePending = false,
  isRestorePending = false,
}: {
  category: Category;

  onEdit?: (category: Category) => void;

  onDelete?: (category: Category) => void;

  onRestore?: (category: Category) => void;

  isDeletePending?: boolean;
  isRestorePending?: boolean;
}) {
  if (category.archived) {
    return (
      <article
        className="
          flex min-h-36
          flex-col justify-between
          rounded-3xl
          bg-surface-subtle
          p-4
        "
      >
        <div className="flex items-start justify-between gap-3">
          <CategoryIcon
            icon={category.icon}
            color={category.color}
            size={42}
            className="opacity-60"
          />

          <span
            className="
              inline-flex
              rounded-full
              bg-surface-active
              px-2 py-1
              text-[9px] font-black
              uppercase tracking-wider
              text-foreground-muted
            "
          >
            Archivováno
          </span>
        </div>

        <div className="mt-5">
          <p className="wrap-break-word text-base font-bold text-foreground-muted">
            {category.name}
          </p>

          <p className="mt-1 text-xs font-semibold text-foreground-muted">
            {describeCategoryUsage(category.usage)}
          </p>

          <button
            type="button"
            onClick={() => onRestore?.(category)}
            disabled={isRestorePending}
            className={cn(
              "mt-4 flex w-full",
              "items-center justify-center gap-2",
              "rounded-full",
              "bg-surface px-3 py-2",
              "text-sm font-black text-primary",
              "transition-colors",
              "hover:bg-primary-subtle",
              "focus-visible:outline-none",
              "focus-visible:ring-2",
              "focus-visible:ring-focus-ring",
              "disabled:cursor-not-allowed",
              "disabled:opacity-50",
            )}
            aria-label={`Obnovit kategorii ${category.name}`}
          >
            <RotateCcw size={15} aria-hidden />

            {isRestorePending ? "Obnovuji..." : "Obnovit"}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative",
        "flex min-h-36",
        "flex-col justify-between",
        "rounded-3xl",
        "bg-surface p-4",
        "transition-colors",
        "hover:bg-surface-hover",
      )}
    >
      <CategoryIcon icon={category.icon} color={category.color} size={42} />

      <div className="mt-5">
        <p className="wrap-break-word text-base font-bold text-foreground">
          {category.name}
        </p>

        {/* Kolik ji toho používá (N1). */}
        <p className="mt-1 text-xs font-semibold text-foreground-muted">
          {describeCategoryUsage(category.usage)}
        </p>
      </div>

      <div
        className={cn(
          "absolute right-3 top-3 z-10",
          "flex items-center gap-1",
          "rounded-3xl",
          "bg-surface p-1",
          "md:opacity-0",
          "md:transition-opacity",
          "md:group-hover:opacity-100",
          "md:group-focus-within:opacity-100",
        )}
        aria-busy={isDeletePending}
      >
        <button
          type="button"
          onClick={() => onEdit?.(category)}
          disabled={isDeletePending}
          className={cn(
            "flex size-9 items-center justify-center",
            "rounded-3xl",
            "text-foreground-muted",
            "transition-colors",
            "hover:bg-primary-subtle",
            "hover:text-primary",
            "focus-visible:outline-none",
            "focus-visible:ring-2",
            "focus-visible:ring-focus-ring",
            "disabled:cursor-not-allowed",
            "disabled:opacity-50",
          )}
          aria-label={`Upravit kategorii ${category.name}`}
          title="Upravit"
        >
          <Edit2 size={16} aria-hidden />
        </button>

        <button
          type="button"
          onClick={() => onDelete?.(category)}
          disabled={isDeletePending}
          className={cn(
            "flex size-9 items-center justify-center",
            "rounded-3xl",
            "text-foreground-muted",
            "transition-colors",
            "hover:bg-danger-subtle",
            "hover:text-danger",
            "focus-visible:outline-none",
            "focus-visible:ring-2",
            "focus-visible:ring-danger/40",
            "disabled:cursor-not-allowed",
            "disabled:opacity-50",
          )}
          aria-label={`Smazat kategorii ${category.name}`}
          title="Smazat"
        >
          <Trash2 size={16} aria-hidden />
        </button>
      </div>
    </article>
  );
}
