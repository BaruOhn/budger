"use client";

import { useState } from "react";

/**
 * Má formulář rozpracované změny? Porovná aktuální hodnoty s hodnotami
 * při otevření okna (JSON). `Modal` podle toho při zavření křížkem nebo
 * Escapem nabídne „Zahodit změny?“.
 */
export function useIsDirty(values: unknown): boolean {
  const snapshot = JSON.stringify(values);

  // Hodnoty při prvním vykreslení – okno se při otevření vytváří znovu.
  const [initialSnapshot] = useState(snapshot);

  return snapshot !== initialSnapshot;
}
