"use client";

import {
  useEffect,
  useRef,
} from "react";

import {
  Paperclip,
  SendHorizontal,
} from "lucide-react";

import { cn } from "@/lib/utils";

export default function ChatInput({
  value,
  onChange,
  onSend,
  isLoading,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;
}) {
  const textareaRef =
    useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!textareaRef.current) {
      return;
    }

    textareaRef.current.style.height =
      "auto";

    textareaRef.current.style.height =
      `${textareaRef.current.scrollHeight}px`;
  }, [value]);

  return (
    <div className="w-full bg-background pb-4 pt-2">
      <div className="mx-auto max-w-3xl pr-4">
        <div
          className={cn(
            "relative flex items-end gap-2",
            "rounded-3xl border border-border",
            "bg-surface px-4 py-3",
            "transition-[border-color,box-shadow]",
            "focus-within:border-primary",
            "focus-within:ring-4",
            "focus-within:ring-focus-ring/20",
          )}
        >
          <button
            type="button"
            disabled
            aria-label="Přílohy zatím nejsou podporované"
            title="Přílohy zatím nejsou podporované"
            className={cn(
              "mb-1 p-2",
              "text-foreground-disabled",
              "disabled:cursor-not-allowed",
            )}
          >
            <Paperclip size={20} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(event) =>
              onChange(event.target.value)
            }
            placeholder="Zeptejte se Budgera na cokoliv..."
            className={cn(
              "max-h-60 w-full resize-none",
              "bg-transparent py-2",
              "font-medium text-foreground",
              "outline-none",
              "placeholder:text-foreground-disabled",
            )}
            disabled={isLoading}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                onSend();
              }
            }}
          />

          <button
            type="button"
            disabled={
              !value.trim() || isLoading
            }
            onClick={onSend}
            aria-label="Odeslat zprávu"
            className={cn(
              "mb-1 flex size-10 shrink-0",
              "items-center justify-center",
              "rounded-3xl",
              "bg-primary text-primary-foreground",
              "transition-[transform,background-color]",
              "hover:bg-primary-hover",
              "active:scale-95",
              "disabled:bg-surface-active",
              "disabled:text-foreground-disabled",
              "disabled:active:scale-100",
            )}
          >
            <SendHorizontal size={20} />
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] font-medium text-foreground-disabled">
          Budger je asistent, nikoliv finanční
          poradce. Může chybovat, proto si
          důležité informace a výstupy vždy
          ověřte.
        </p>
      </div>
    </div>
  );
}