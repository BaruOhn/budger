import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/** Vykreslí indikátor načítání stránky. */
export default function PageLoader({ className }: { className?: string }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-foreground-muted",
        className,
      )}
    >
      <LoaderCircle
        size={32}
        aria-hidden="true"
        className="animate-spin text-primary"
      />

      <p className={TEXT.text}>Načítám…</p>
    </div>
  );
}
