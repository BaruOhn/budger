"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

import { HISTORY_MONTH_QUERY_PARAM, type MonthKey } from "@/lib/history/period";

export type SearchParamsSnapshot = Record<
  string,
  string | string[] | undefined
>;

function createUrlSearchParams(
  snapshot: SearchParamsSnapshot,
): URLSearchParams {
  const params = new URLSearchParams();

  Object.entries(snapshot).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => {
        params.append(key, item);
      });

      return;
    }

    if (value !== undefined) {
      params.set(key, value);
    }
  });

  return params;
}

/**
 * Přepnutí zobrazovaného měsíce přes parametr ?month= v URL.
 * Ostatní parametry stránky (filtry, stránkování) zůstanou zachované.
 * Používá ho MonthDropdown (výběr měsíce vedle nadpisu stránky).
 */
export function useMonthNavigation(
  value: MonthKey,
  searchParams: SearchParamsSnapshot = {},
) {
  const router = useRouter();
  const pathname = usePathname();

  const [isPending, startTransition] = useTransition();

  const navigateToMonth = (month: MonthKey) => {
    if (month === value) {
      return;
    }

    const params = createUrlSearchParams(searchParams);

    /*
     * set odstraní i případné duplicitní
     * hodnoty month z původního URL.
     */
    params.set(HISTORY_MONTH_QUERY_PARAM, month);

    const queryString = params.toString();

    const href = queryString ? `${pathname}?${queryString}` : pathname;

    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  };

  return { isPending, navigateToMonth };
}
