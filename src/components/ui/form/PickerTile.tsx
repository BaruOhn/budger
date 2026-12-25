"use client";

import { useId, type ReactNode, type Ref } from "react";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  FIELD_SURFACE_CLASS_NAME,
  useFieldControlProps,
  useFieldLabelId,
} from "./field-control";

/**
 * Vykreslí pole se vzhledem ostatních polí, které otevře dílčí pohled okna
 * s výběrem (kategorie, štítky, ikona, barva).
 */
export default function PickerTile({
  leading,
  children,
  onOpen,
  disabled = false,
  ref,
}: {
  leading?: ReactNode;
  // Vybraná hodnota, nebo výzva („Vybrat kategorii“).
  children: ReactNode;
  onOpen: () => void;
  disabled?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  const fieldProps = useFieldControlProps({});

  const labelId = useFieldLabelId();
  const valueId = useId();

  return (
    <button
      ref={ref}
      id={fieldProps.id}
      aria-describedby={fieldProps["aria-describedby"]}
      data-invalid={fieldProps["aria-invalid"] ? "true" : undefined}
      type="button"
      disabled={disabled}
      onClick={onOpen}
      // Čtečka slyší popisek i vybranou hodnotu („Kategorie Jídlo“).
      aria-labelledby={[labelId, valueId].filter(Boolean).join(" ")}
      className={cn(
        FIELD_SURFACE_CLASS_NAME,
        "flex items-center gap-3 text-left hover:bg-surface-hover",
      )}
    >
      {leading && <span className="flex shrink-0">{leading}</span>}

      <span id={valueId} className="min-w-0 flex-1 truncate">
        {children}
      </span>

      <ChevronRight
        size={18}
        aria-hidden="true"
        className="shrink-0 text-foreground-muted"
      />
    </button>
  );
}
