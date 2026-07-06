"use client";

import React, { useRef, useEffect } from "react";
import { SendHorizontal, Paperclip } from "lucide-react";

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!textareaRef.current) return;

    textareaRef.current.style.height = "auto";
    textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
  }, [value]);

  return (
    <div className="w-full bg-background/80 pb-4 pt-2 backdrop-blur-md">
      <div className="mx-auto max-w-3xl px-2">
        <div className="relative flex items-end gap-2 rounded-3xl border border-border/60 bg-surface px-4 py-3 shadow-sm transition-focus-within focus-within:border-accent/50 focus-within:ring-1 focus-within:ring-accent/50">
          <button
            type="button"
            className="mb-1 p-2 text-foreground-muted transition-colors hover:text-foreground"
            title="Přílohy zatím nejsou podporované"
          >
            <Paperclip size={20} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Zeptejte se Budgera na cokoliv..."
            className="max-h-60 w-full resize-none bg-transparent py-2 font-medium text-foreground outline-none placeholder:text-foreground-muted/50"
            disabled={isLoading}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSend();
              }
            }}
          />

          <button
            type="button"
            disabled={!value.trim() || isLoading}
            onClick={onSend}
            className="mb-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-all hover:opacity-90 disabled:bg-border disabled:text-foreground-muted active:scale-95"
          >
            <SendHorizontal size={20} />
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] font-medium text-foreground-muted/60">
          Budger je asistent, nikoliv finanční poradce. Může chybovat, proto si
          důležité informace a výstupy vždy ověřte.
        </p>
      </div>
    </div>
  );
}