"use client";

import React, { useState, useRef, useEffect } from "react";
import { SendHorizontal, Paperclip } from "lucide-react";

export default function ChatInput({ walletId }: { walletId: string }) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize logika pro textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  const handleSend = () => {
    if (!message.trim()) return;
    console.log(`Odesílám dotaz: "${message}" z peněženky: ${walletId}`);
    // Zde bude budoucí logika odeslání na API...
    setMessage(""); // Vyčištění po odeslání
  };

  return (
    <div className="w-full bg-background/80 backdrop-blur-md pb-4 pt-2">
      <div className="mx-auto max-w-3xl px-2">
        <div className="relative flex items-end gap-2 rounded-3xl border border-border/60 bg-surface px-4 py-3 shadow-sm transition-focus-within focus-within:border-accent/50 focus-within:ring-1 focus-within:ring-accent/50">

          <button className="mb-1 p-2 text-foreground-muted hover:text-foreground transition-colors">
            <Paperclip size={20} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Zeptejte se Budgera na cokoliv..."
            className="max-h-60 w-full resize-none bg-transparent py-2 font-medium text-foreground outline-none placeholder:text-foreground-muted/50"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />

          <button
            disabled={!message.trim()}
            onClick={handleSend}
            className="mb-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-all hover:opacity-90 disabled:bg-border disabled:text-foreground-muted active:scale-95"
          >
            <SendHorizontal size={20} />
          </button>
        </div>
        <p className="mt-3 text-center text-[11px] font-medium text-foreground-muted/60">
          Budger je asistent, nikoliv finanční poradce. Může chybovat, proto si důležité informace a výstupy vždy ověřte.        
        </p>
      </div>
    </div>
  );
}