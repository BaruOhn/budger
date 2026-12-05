import { Children, isValidElement, type ReactNode } from "react";

import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  children: ReactNode;

  htmlFor?: string;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;

  /*
   * Text před polem (např. „Kč“). Leží nad polem a kliknutí propouští
   * do něj; čtečka ho nečte (jméno pole dává popisek nad plochou).
   * Velikost písma musí být stejná jako u pole (`prefixClassName`).
   */
  prefix?: string;
  prefixClassName?: string;

  className?: string;
  controlClassName?: string;
}

/*
 * Pole formuláře (MOD1a): šedá plocha je přímo samotný prvek – `input`,
 * `select`, `textarea` nebo tlačítko se roztáhne přes celou plochu a
 * odsazení má uvnitř sebe. Kliknutí kamkoli do plochy tak funguje
 * nativně (zaměření, výběr textu, nabídka data i výběru) bez skriptu.
 */
const CONTROL_FILL_CLASS_NAME = cn(
  "[&>:is(input,select,textarea,button)]:min-w-0",
  "[&>:is(input,select,textarea,button)]:w-full",
  "[&>:is(input,select,textarea,button)]:self-stretch",
  "[&>:is(input,select,textarea,button)]:px-4",
  "[&>textarea]:py-4",
  // Místo pro vlastní šipku výběru, prohlížečová se skryje.
  "[&>select]:appearance-none [&>select]:pr-12",
);

export function Field({
  label,
  children,

  htmlFor,
  description,
  error,
  required = false,

  prefix,
  prefixClassName,

  className,
  controlClassName,
}: FieldProps) {
  const descriptionId = htmlFor ? `${htmlFor}-description` : undefined;

  const errorId = htmlFor ? `${htmlFor}-error` : undefined;

  // Výběr dostane jednotnou šipku (dřív tři různé, u peněženky žádná).
  const hasSelect = Children.toArray(children).some(
    (child) => isValidElement(child) && child.type === "select",
  );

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

          CONTROL_FILL_CLASS_NAME,
          /*
           * Pole začíná za předponou: odsazení 1rem + šířka „Kč“ (1,2em
           * písmem pole, s rezervou 1,25em) + mezera 0,75rem.
           */
          prefix && "[&>input]:pl-[calc(1.75rem+1.25em)]",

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
        {prefix && (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute left-4",
              "font-black text-foreground-muted",
              prefixClassName,
            )}
          >
            {prefix}
          </span>
        )}

        {children}

        {hasSelect && (
          <ChevronDown
            size={20}
            aria-hidden="true"
            className="pointer-events-none absolute right-4 text-foreground-muted"
          />
        )}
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
