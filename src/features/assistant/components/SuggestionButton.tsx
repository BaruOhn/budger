import { ArrowUpRight } from "lucide-react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/** Vykreslí návrh otázky, klik ho rovnou odešle asistentovi. */
export default function SuggestionButton({
  label,
  onClick,
}: {
  label: string;
  onClick: (label: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(label)}
      className={cn(
        "group flex h-full min-h-12 flex-col justify-between",
        "rounded-surface bg-surface p-5 text-left",
        "hover:bg-primary-subtle active:scale-[0.99]",
        FOCUS_RING.line,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn(TEXT.text, "leading-relaxed text-foreground")}>
          {label}
        </span>

        <ArrowUpRight
          size={18}
          aria-hidden="true"
          className={`
          text-foreground-disabled
          transition-[transform,color]
          group-hover:translate-x-0.5
          group-hover:-translate-y-0.5
          group-hover:text-primary
        `}
        />
      </div>
    </button>
  );
}
