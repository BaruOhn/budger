"use client";

import {
    useTransition,
} from "react";
import {
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import {
    usePathname,
    useRouter,
} from "next/navigation";

import { cn } from "@/lib/utils";

import {
    HISTORY_MONTH_QUERY_PARAM,
    type HistoryMonthOption,
    type MonthKey,
} from "@/lib/history/period";

type SearchParamsSnapshot = Record<
    string,
    string | string[] | undefined
>;

interface MonthPickerProps {
    value: MonthKey;
    options: HistoryMonthOption[];
    olderMonthKey: MonthKey | null;
    newerMonthKey: MonthKey | null;

    /**
     * Aktuální search parametry stránky.
     * Při změně měsíce zachováme například
     * budoucí filtry nebo stránkování.
     */
    searchParams?: SearchParamsSnapshot;

    className?: string;
}

function createUrlSearchParams(
    snapshot: SearchParamsSnapshot,
): URLSearchParams {
    const params =
        new URLSearchParams();

    Object.entries(snapshot).forEach(
        ([key, value]) => {
            if (Array.isArray(value)) {
                value.forEach((item) => {
                    params.append(
                        key,
                        item,
                    );
                });

                return;
            }

            if (value !== undefined) {
                params.set(
                    key,
                    value,
                );
            }
        },
    );

    return params;
}

export default function MonthPicker({
    value,
    options,
    olderMonthKey,
    newerMonthKey,
    searchParams = {},
    className,
}: MonthPickerProps) {
    const router = useRouter();
    const pathname = usePathname();

    const [
        isPending,
        startTransition,
    ] = useTransition();

    const navigateToMonth = (
        month: MonthKey,
    ) => {
        if (month === value) {
            return;
        }

        const params =
            createUrlSearchParams(
                searchParams,
            );

        /*
         * set odstraní i případné duplicitní
         * hodnoty month z původního URL.
         */
        params.set(
            HISTORY_MONTH_QUERY_PARAM,
            month,
        );

        const queryString =
            params.toString();

        const href = queryString
            ? `${pathname}?${queryString}`
            : pathname;

        startTransition(() => {
            router.replace(
                href,
                {
                    scroll: false,
                },
            );
        });
    };

    return (
        <div
            className={cn(
                "flex items-center gap-2",
                className,
            )}
            aria-label="Výběr zobrazovaného měsíce"
            aria-busy={isPending}
        >
            <button
                type="button"
                disabled={
                    isPending ||
                    !olderMonthKey
                }
                onClick={() => {
                    if (olderMonthKey) {
                        navigateToMonth(
                            olderMonthKey,
                        );
                    }
                }}
                aria-label="Zobrazit starší měsíc"
                className="
          inline-flex size-10
          shrink-0 items-center
          justify-center rounded-3xl
          bg-surface text-foreground
          transition-colors
          hover:bg-surface-hover
          disabled:cursor-not-allowed
          disabled:opacity-40
        "
            >
                <ChevronLeft
                    size={18}
                    aria-hidden="true"
                />
            </button>

            <select
                value={value}
                disabled={isPending}
                onChange={(event) =>
                    navigateToMonth(
                        event.target.value,
                    )
                }
                aria-label="Zobrazovaný měsíc"
                className="
          h-10 min-w-44
          rounded-3xl
          bg-surface
          px-4
          text-sm font-bold
          text-foreground
          outline-none
          transition-colors
          hover:bg-surface-hover
          focus:border-primary
          disabled:cursor-wait
          disabled:opacity-60
        "
            >
                {options.map(
                    (option) => (
                        <option
                            key={option.value}
                            value={option.value}
                        >
                            {option.label}
                        </option>
                    ),
                )}
            </select>

            <button
                type="button"
                disabled={
                    isPending ||
                    !newerMonthKey
                }
                onClick={() => {
                    if (newerMonthKey) {
                        navigateToMonth(
                            newerMonthKey,
                        );
                    }
                }}
                aria-label="Zobrazit novější měsíc"
                className="
          inline-flex size-10
          shrink-0 items-center
          justify-center rounded-3xl
          bg-surface text-foreground
          transition-colors
          hover:bg-surface-hover
          disabled:cursor-not-allowed
          disabled:opacity-40
        "
            >
                <ChevronRight
                    size={18}
                    aria-hidden="true"
                />
            </button>
        </div>
    );
}