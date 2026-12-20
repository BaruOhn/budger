"use client";

import { useSyncExternalStore } from "react";

// Od 1024 px (`lg`) je sidebar podle uložené volby, pod ním sbalený (FE-1).
const DESKTOP_QUERY = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);

  query.addEventListener("change", onChange);

  return () => query.removeEventListener("change", onChange);
}

/**
 * Je obrazovka široká aspoň 1024 px? Jen pro to, co CSS neumí (popisky
 * pro čtečky); vzhled podle šířky řeší CSS. Server šířku nezná,
 * počítá s počítačem.
 */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );
}
