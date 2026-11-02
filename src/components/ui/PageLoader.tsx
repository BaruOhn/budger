import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Indikátor načítání pro soubory loading.tsx.
 */
export default function PageLoader({ className }: { className?: string }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-foreground-muted",
        className,
      )}
    >
      <LoaderCircle size={32} className="animate-spin text-primary" />

      <p className="text-sm font-bold">Načítám…</p>
    </div>
  );
}
