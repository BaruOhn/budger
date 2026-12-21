"use client";

import { useState } from "react";

/**
 * Zjistí, zda má formulář rozpracované změny oproti hodnotám při otevření
 * okna. `Modal` podle toho při zavření nabídne „Zahodit změny?“.
 */
export function useIsDirty(values: unknown): boolean {
  const snapshot = JSON.stringify(values);

  const [initialSnapshot] = useState(snapshot);

  return snapshot !== initialSnapshot;
}
