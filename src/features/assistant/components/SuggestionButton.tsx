// src/features/assistant/components/SuggestionButton.tsx

import { ArrowUpRight } from "lucide-react";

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
      className={`
        group
        flex h-full min-h-12
        flex-col justify-between
        rounded-3xl
        bg-surface
        p-5 text-left
        hover:border-primary/20
        hover:bg-primary-subtle
        active:scale-[0.99]
      `}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold leading-relaxed text-foreground">
          {label}
        </span>

        <ArrowUpRight
          size={18}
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
