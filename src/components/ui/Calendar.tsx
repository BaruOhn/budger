"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  addDays,
  addMonths,
  clampDate,
  formatCalendarDay,
  formatCalendarMonth,
  getCalendarWeeks,
  isWithinRange,
  startOfMonth,
  weekdayIndex,
  WEEKDAY_LABELS,
  WEEKDAY_NAMES,
} from "@/lib/calendar";
import { isDateOnlyString, localDateToDateOnly } from "@/lib/date-only";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

// Klávesa → posun zaměřeného dne (vzor „date picker“ z WAI-ARIA APG).
function getKeyTarget(event: KeyboardEvent, focused: string): string | null {
  switch (event.key) {
    case "ArrowLeft":
      return addDays(focused, -1);
    case "ArrowRight":
      return addDays(focused, 1);
    case "ArrowUp":
      return addDays(focused, -7);
    case "ArrowDown":
      return addDays(focused, 7);
    case "Home":
      return addDays(focused, -weekdayIndex(focused));
    case "End":
      return addDays(focused, 6 - weekdayIndex(focused));
    case "PageUp":
      return addMonths(focused, event.shiftKey ? -12 : -1);
    case "PageDown":
      return addMonths(focused, event.shiftKey ? 12 : 1);
    default:
      return null;
  }
}

const NAV_BUTTON_CLASS_NAME = cn(
  "flex size-9 items-center justify-center rounded-full",
  "text-foreground-muted transition-colors",
  "hover:bg-surface-hover hover:text-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
  "disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
);

/**
 * Kalendář pro výběr data (MOD1g) – nahrazuje nativní výběr prohlížeče,
 * který nejde nastylovat a v každém prohlížeči vypadá jinak. Používá ho
 * nabídka u data v řádku importu i dílčí pohled „Vybrat datum“ v oknech.
 *
 * Hodnoty jsou YYYY-MM-DD. Týden začíná pondělím, dnešek je orámovaný,
 * vybraný den vyplněný. Dny mimo `min`/`max` nejdou vybrat.
 *
 * Ovládání klávesnicí podle vzoru WAI-ARIA: do mřížky vede jediná
 * zastávka tabulátoru (zaměřený den), šipky posouvají o den / týden,
 * Home/End na začátek / konec týdne, PageUp/PageDown o měsíc
 * (se Shiftem o rok), Enter nebo mezerník den vybere.
 */
export default function Calendar({
  value,
  onSelect,
  min,
  max,
  today = localDateToDateOnly(new Date()),
  compact = false,
  onClear,
  clearLabel = "Zrušit datum",
}: {
  value: string;
  onSelect: (value: string) => void;
  min?: string;
  max?: string;
  today?: string;
  // Menší dny pro nabídku v řádku importu.
  compact?: boolean;
  // Volitelné datum (konec pravidelné platby) jde i odebrat.
  onClear?: () => void;
  clearLabel?: string;
}) {
  const headingId = useId();

  const gridRef = useRef<HTMLTableElement>(null);

  // Fokus se přesouvá jen po ovládání klávesnicí, ne po kliknutí na šipku.
  const moveFocusRef = useRef(false);

  const [focused, setFocused] = useState(() =>
    clampDate(isDateOnlyString(value) ? value : today, min, max),
  );

  const month = startOfMonth(focused);

  const weeks = getCalendarWeeks(month);

  const canGoBack = !min || addDays(month, -1) >= min;

  const canGoForward = !max || addMonths(month, 1) <= max;

  useEffect(() => {
    if (!moveFocusRef.current) {
      return;
    }

    moveFocusRef.current = false;

    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)
      ?.focus();
  }, [focused]);

  const showMonth = (months: number) => {
    setFocused((current) => clampDate(addMonths(current, months), min, max));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const target = getKeyTarget(event, focused);

    if (!target) {
      return;
    }

    event.preventDefault();

    moveFocusRef.current = true;

    setFocused(clampDate(target, min, max));
  };

  const isTodaySelectable = isWithinRange(today, min, max);

  return (
    <div className="select-none">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => showMonth(-1)}
          disabled={!canGoBack}
          aria-label="Předchozí měsíc"
          className={NAV_BUTTON_CLASS_NAME}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        <h3
          id={headingId}
          aria-live="polite"
          className={cn(
            compact ? TEXT.strong : TEXT.item,
            "text-foreground first-letter:uppercase",
          )}
        >
          {formatCalendarMonth(month)}
        </h3>

        <button
          type="button"
          onClick={() => showMonth(1)}
          disabled={!canGoForward}
          aria-label="Další měsíc"
          className={NAV_BUTTON_CLASS_NAME}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      <table
        ref={gridRef}
        role="grid"
        aria-labelledby={headingId}
        onKeyDown={handleKeyDown}
        className="w-full table-fixed border-collapse"
      >
        <thead>
          <tr>
            {WEEKDAY_LABELS.map((label, index) => (
              <th
                key={label}
                scope="col"
                abbr={WEEKDAY_NAMES[index]}
                className={cn(TEXT.caption, "pb-1")}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const isSelected = day === value;

                const isToday = day === today;

                const isOutsideMonth = !day.startsWith(month.slice(0, 7));

                const isDisabled = !isWithinRange(day, min, max);

                return (
                  <td
                    key={day}
                    aria-selected={isSelected}
                    className="p-0.5 text-center"
                  >
                    <button
                      type="button"
                      data-date={day}
                      // Do mřížky vede jen zaměřený den (roving tabindex).
                      tabIndex={day === focused ? 0 : -1}
                      // Nabídka v řádku importu po otevření zaměří tento den.
                      data-autofocus={day === focused || undefined}
                      // Den mimo rozsah zůstává zaměřitelný šipkami,
                      // jen nejde vybrat.
                      aria-disabled={isDisabled || undefined}
                      aria-current={isToday ? "date" : undefined}
                      aria-label={formatCalendarDay(day)}
                      onClick={() => {
                        if (!isDisabled) {
                          onSelect(day);
                        }
                      }}
                      className={cn(
                        "mx-auto flex w-full items-center justify-center rounded-full",
                        compact
                          ? [TEXT.caption, "h-8 font-bold"]
                          : [TEXT.strong, "h-10"],
                        "tabular-nums transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : cn(
                              "hover:bg-surface-hover",
                              isToday &&
                                "text-primary ring-1 ring-inset ring-primary",
                              isOutsideMonth
                                ? "text-foreground-disabled"
                                : "text-foreground",
                            ),
                        isDisabled &&
                          "cursor-not-allowed text-foreground-disabled line-through opacity-60 hover:bg-transparent",
                      )}
                    >
                      {Number(day.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {(isTodaySelectable || onClear) && (
        <div className="mt-2 flex items-center justify-between gap-2">
          {isTodaySelectable ? (
            <button
              type="button"
              onClick={() => onSelect(today)}
              className={cn(
                TEXT.strong,
                "rounded-full px-3 py-1.5 text-primary transition-colors hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              )}
            >
              Dnes
            </button>
          ) : (
            <span />
          )}

          {onClear && value && (
            <button
              type="button"
              onClick={onClear}
              className={cn(
                TEXT.strong,
                "rounded-full px-3 py-1.5 text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              )}
            >
              {clearLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
