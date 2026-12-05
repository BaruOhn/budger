"use client";

import type { Ref, SelectHTMLAttributes } from "react";

import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

import { FIELD_SURFACE_CLASS_NAME, useFieldControlProps } from "./fieldControl";

/**
 * Výběr se vzhledem ostatních polí (MOD1f). Šipka je součástí
 * komponenty a propouští kliknutí do výběru; prohlížečová je skrytá.
 */
export default function Select({
  className,
  ref,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  const fieldProps = useFieldControlProps(props);

  return (
    <div className="relative flex min-w-0 items-center">
      <select
        ref={ref}
        {...props}
        {...fieldProps}
        className={cn(
          FIELD_SURFACE_CLASS_NAME,
          "cursor-pointer appearance-none truncate pr-12",
          className,
        )}
      />

      <ChevronDown
        size={20}
        aria-hidden="true"
        className="pointer-events-none absolute right-4 text-foreground-muted"
      />
    </div>
  );
}
