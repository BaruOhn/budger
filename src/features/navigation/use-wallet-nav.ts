"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";

import type { NavItem } from "./types";

/**
 * Vrátí adresy položek navigace peněženky a funkci, která pozná aktivní
 * položku.
 *
 * Sdílí ho sidebar, spodní lišta i menu na mobilu, aby se chovaly stejně.
 */
export function useWalletNav(walletId: string) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedMonth = searchParams.get(HISTORY_MONTH_QUERY_PARAM);

  const pathFor = (item: NavItem) =>
    item.href === "/" ? `/${walletId}` : `/${walletId}${item.href}`;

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

    // Přehled je aktivní jen na své adrese, jinak by byl aktivní všude.
    if (path === `/${walletId}`) {
      return pathname === path;
    }

    return pathname === path || pathname.startsWith(`${path}/`);
  };

  return { hrefFor, isActive };
}
