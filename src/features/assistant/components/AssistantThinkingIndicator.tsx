// src/features/assistant/components/AssistantThinkingIndicator.tsx

import Image from "next/image";

import { cn } from "@/lib/utils";

export default function AssistantThinkingIndicator() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Budger připravuje odpověď"
      className={cn(
        "mr-auto",
        "rounded-3xl rounded-bl-lg",
        "border border-border",
        "bg-surface",
        "px-5 py-4",
        "text-sm font-bold",
        "text-foreground-muted",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "relative size-5 shrink-0",
            "animate-pulse",
            "motion-reduce:animate-none",
          )}
        >
          <Image
            src="/images/budger_logo.png"
            alt=""
            fill
            sizes="20px"
            className="object-contain"
          />
        </span>

        <span>Budger přemýšlí</span>

        <span
          aria-hidden="true"
          className="inline-flex items-center gap-1"
        >
          <span
            className={cn(
              "size-1.5 rounded-full",
              "bg-primary",
              "animate-bounce",
              "motion-reduce:animate-none",
            )}
          />

          <span
            className={cn(
              "size-1.5 rounded-full",
              "bg-primary",
              "animate-bounce",
              "[animation-delay:150ms]",
              "motion-reduce:animate-none",
            )}
          />

          <span
            className={cn(
              "size-1.5 rounded-full",
              "bg-primary",
              "animate-bounce",
              "[animation-delay:300ms]",
              "motion-reduce:animate-none",
            )}
          />
        </span>

        <span className="sr-only">
          Probíhá načítání odpovědi.
        </span>
      </div>
    </div>
  );
}