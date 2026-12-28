import type { ReactNode } from "react";

/**
 * Vykreslí důležitou část věty tučně a barvou hlavního textu, okolní text
 * bývá tlumený.
 */
export default function Strong({ children }: { children: ReactNode }) {
  return <strong className="font-black text-foreground">{children}</strong>;
}
