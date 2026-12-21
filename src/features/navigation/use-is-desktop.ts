"use client";

import { useSyncExternalStore } from "react";

// Stejná mez jako `lg` v Tailwindu (1024 px).
const DESKTOP_QUERY = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);

  query.addEventListener("change", onChange);

  return () => query.removeEventListener("change", onChange);
}

/**
 * Ověří, zda je obrazovka široká aspoň 1024 px.
 * Jen pro chování, které CSS neumí.
 */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );
}
