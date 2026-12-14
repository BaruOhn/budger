"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/history/period";

import type { NavItem } from "./types";

/**
 * Adresy položek menu peněženky a která je aktivní. Sdílí je sidebar
 * a mobilní spodní lišta (FE-1), aby se chovaly stejně – včetně
 * zachování vybraného měsíce u stránek, které ho mají.
 */
export function useWalletNav(walletId: string) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedMonth = searchParams.get(HISTORY_MONTH_QUERY_PARAM);

  const pathFor = (item: NavItem) => {
    if (item.href === "/") {
      return `/${walletId}`;
    }

    const normalizedPath = item.href.startsWith("/")
      ? item.href
      : `/${item.href}`;

    return `/${walletId}${normalizedPath}`;
  };

  const hrefFor = (item: NavItem) => {
    const path = pathFor(item);

    if (!item.preserveMonth || !selectedMonth) {
      return path;
    }

    const params = new URLSearchParams();

    params.set(HISTORY_MONTH_QUERY_PARAM, selectedMonth);

    return `${path}?${params.toString()}`;
  };

  const isActive = (item: NavItem) => {
    const path = pathFor(item);

    const isOnRelatedPage = item.activeAlsoOn?.some((related) => {
      const relatedPath = `/${walletId}${related}`;

      return pathname === relatedPath || pathname.startsWith(`${relatedPath}/`);
    });

    if (isOnRelatedPage) {
      return true;
    }

    // Přehled je aktivní jen na své adrese, ne na všech podstránkách.
    if (path === `/${walletId}`) {
      return pathname === path;
    }

    return pathname === path || pathname.startsWith(`${path}/`);
  };

  return { hrefFor, isActive };
}
