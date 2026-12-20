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
 * Zobrazení Seznam / Mřížka, které si stránka pamatuje. Server předá
 * volbu z cookie (`initialMode`), takže první vykreslení už sedí.
 *
 * V prohlížeči se čte přímo cookie: po návratu tlačítkem zpět použije
 * Next.js uloženou podobu stránky, kde by `initialMode` mohl být starý.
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
