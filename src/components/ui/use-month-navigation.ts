"use client";

import { useOptimistic, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

import { HISTORY_MONTH_QUERY_PARAM, type MonthKey } from "@/lib/month-period";
import type { SearchParams } from "@/lib/search-params";

function createUrlSearchParams(searchParams: SearchParams): URLSearchParams {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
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
 * Přepíná zobrazený měsíc přes `?month=` a ostatní parametry stránky
 * zachová.
 *
 * `month` je měsíc, na který právě přecházíme (`useOptimistic`), aby
 * se ukázal hned a dvě rychlá kliknutí posunula o dva měsíce.
 */
export function useMonthNavigation(
  value: MonthKey,
  searchParams: SearchParams = {},
) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [month, setOptimisticMonth] = useOptimistic(value);

  const navigateToMonth = (target: MonthKey) => {
    if (target === month) {
      return;
    }

    const params = createUrlSearchParams(searchParams);
    params.set(HISTORY_MONTH_QUERY_PARAM, target);
    const queryString = params.toString();

    const href = queryString ? `${pathname}?${queryString}` : pathname;

    startTransition(() => {
      setOptimisticMonth(target);
      router.replace(href, { scroll: false });
    });
  };

  return { month, isPending, navigateToMonth };
}
