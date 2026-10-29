import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  children: ReactNode;

  htmlFor?: string;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;

  className?: string;
  controlClassName?: string;
}

export function Field({
  label,
  children,

  htmlFor,
  description,
  error,
  required = false,

  className,
  controlClassName,
}: FieldProps) {
  const descriptionId = htmlFor ? `${htmlFor}-description` : undefined;

  const errorId = htmlFor ? `${htmlFor}-error` : undefined;

  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <label
        htmlFor={htmlFor}
        className="
          text-sm font-extrabold
          text-foreground-muted
        "
      >
        {label}

        {required && (
          <>
            {" "}
            <span aria-hidden="true" className="text-danger">
              *
            </span>
          </>
        )}
      </label>

      <div
        data-invalid={error ? "true" : undefined}
        className={cn(
          "relative flex min-h-16",
          "min-w-0 w-full",
          "items-center",
          "rounded-3xl",
          "bg-surface-subtle",
          "px-4",

          "transition-[background-color,box-shadow]",

          /*
           * Ring se vykresluje dovnitř prvku,
           * takže ho scrollovací viewport
           * nemůže oříznout.
           */
          "focus-within:bg-surface",
          "focus-within:ring-2",
          "focus-within:ring-inset",
          "focus-within:ring-focus-ring/60",

          error && ["bg-danger-subtle/40", "focus-within:ring-danger/70"],

          controlClassName,
        )}
      >
        {children}
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="
            px-1
            text-xs font-bold
            leading-relaxed
            text-danger
          "
        >
          {error}
        </p>
      ) : (
        description && (
          <p
            id={descriptionId}
            className="
              px-1
              text-xs font-semibold
              leading-relaxed
              text-foreground-muted
            "
          >
            {description}
          </p>
        )
      )}
    </div>
  );
}
