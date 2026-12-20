"use client";

import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Pole Hledat s lupou a křížkem, který text smaže (stejně jako Escape).
 * Text má velikost `field` (16 px) – při menším by Safari na iPhonu po
 * klepnutí do pole stránku přiblížilo.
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

  // Šířka a výška pole (výchozí 40 px).
  className?: string;

  // Dílčí pohled, kde se hned píše (výběr ikony).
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
          /*
           * Escape nejdřív smaže hledání. Zastaví se, aby zároveň nezavřel
           * okno nebo nabídku, ve které pole je; podruhé už je zavře.
           */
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
          "outline-none transition-[box-shadow] focus:ring-2 focus:ring-inset focus:ring-focus-ring/60",
          // Prohlížečový křížek nahrazuje vlastní.
          "[&::-webkit-search-cancel-button]:appearance-none",
        )}
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Smazat hledání"
          className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
