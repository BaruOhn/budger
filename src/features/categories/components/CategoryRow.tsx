import { Edit2, RotateCcw, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { describeCategoryUsage } from "../categoryUsage";
import type { Category } from "../types";

import CategoryIcon from "./CategoryIcon";

export default function CategoryRow({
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
      <div
        className="
          flex items-center justify-between
          gap-4
          bg-surface-subtle
          px-4 py-4
          md:px-6
        "
      >
        <div className="flex min-w-0 items-center gap-4">
          <CategoryIcon
            icon={category.icon}
            color={category.color}
            size={38}
            className="opacity-60"
          />

          <div className="min-w-0">
            <span className="block truncate text-base font-bold text-foreground-muted">
              {category.name}
            </span>

            <span
              className="
                mt-1 inline-flex
                rounded-full
                bg-surface-active
                px-2 py-0.5
                text-[10px] font-black
                uppercase tracking-wider
                text-foreground-muted
              "
            >
              Archivováno
            </span>

            <span className="mt-1 block truncate text-sm font-semibold text-foreground-muted">
              {describeCategoryUsage(category.usage)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRestore?.(category)}
          disabled={isRestorePending}
          className={cn(
            "flex shrink-0 items-center gap-2",
            "rounded-full px-3 py-2",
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
    );
  }

  return (
    <div
      className={cn(
        "group relative",
        "flex items-center justify-between",
        "gap-4 px-4 py-4",
        "transition-colors",
        "hover:bg-surface-hover",
        "md:px-6",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1",
          "items-center gap-4",
          "pr-24",
          "transition-[padding]",
          "md:pr-0",
          "md:group-hover:pr-24",
          "md:group-focus-within:pr-24",
        )}
      >
        <CategoryIcon icon={category.icon} color={category.color} size={38} />

        <div className="min-w-0">
          <p className="truncate text-base font-bold text-foreground">
            {category.name}
          </p>

          {/* Kolik ji toho používá (N1) – vidět před smazáním. */}
          <p className="mt-0.5 truncate text-sm font-semibold text-foreground-muted">
            {describeCategoryUsage(category.usage)}
          </p>
        </div>
      </div>

      <div
        className={cn(
          "absolute right-4 top-1/2 z-10",
          "flex -translate-y-1/2 items-center gap-1",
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
    </div>
  );
}
