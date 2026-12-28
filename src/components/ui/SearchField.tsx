"use client";

import { Search, X } from "lucide-react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Vykreslí pole Hledat s lupou a křížkem, který text smaže (stejně jako Escape).
 *
 * Písmo má 16 px, při menším by Safari na iPhonu po klepnutí do pole
 * stránku přiblížilo.
 */
export default function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;

  className?: string;

  // Pro dílčí pohled, kde se hned píše (výběr ikony).
  autoFocus?: boolean;
}) {
  return (
    <div className={cn("relative h-10 w-full", className)}>
      <Search
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted"
      />

      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // Escape nejdřív smaže hledání a zastavíme ho, aby nezavřel i okno (podruhé ho zavře).
          if (event.key === "Escape" && value) {
            event.preventDefault();
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
            onChange("");
          }
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={cn(
          "h-full w-full rounded-full bg-surface-subtle pl-10 pr-10",
          TEXT.field,
          "text-foreground placeholder:text-foreground-disabled",
          "outline-none transition-shadow",
          FOCUS_RING.field,
          // Křížek prohlížeče skryjeme, máme vlastní.
          "[&::-webkit-search-cancel-button]:appearance-none",
        )}
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Smazat hledání"
          className={cn(
            "absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground",
            FOCUS_RING.button,
          )}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
