"use client";

import { useCallback, useState } from "react";

import {
  findCookieValue,
  getViewModeCookieName,
  parseViewMode,
  saveViewMode,
  type ViewMode,
  type ViewModePage,
} from "@/lib/view-mode";

/**
 * Vrátí zobrazení Seznam / Mřížka, které si stránka pamatuje, a funkci
 * pro jeho změnu.
 */
export function useViewMode(page: ViewModePage, initialMode: ViewMode) {
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof document === "undefined"
      ? initialMode
      : parseViewMode(
          findCookieValue(document.cookie, getViewModeCookieName(page)),
        ),
  );

  const changeViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      saveViewMode(page, mode);
    },
    [page],
  );

  return [viewMode, changeViewMode] as const;
}
