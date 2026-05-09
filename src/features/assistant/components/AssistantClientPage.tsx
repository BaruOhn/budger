"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import ChatInput from "./ChatInput";
import SuggestionButton from "./SuggestionButton";
import { CHAT_SUGGESTIONS } from "../constants";

export default function AssistantClientPage({ walletId }: { walletId: string }) {
  const handleSuggestionClick = (query: string) => {
    console.log(`Dotaz na asistenta v peněžence ${walletId}:`, query);
    // Zde později napojíš vložení textu do inputu nebo rovnou odeslání dotazu
  };

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex flex-1 flex-col overflow-hidden">

        {/* Chat Area / Welcome Screen */}
        <div className="flex-1 overflow-y-auto px-4 pt-20">
          <div className="mx-auto max-w-3xl">

            {/* Úvodní pozdrav */}
            <div className="mb-12 mt-20 flex flex-col items-center text-center">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-accent to-accent/60 text-white shadow-xl shadow-accent/20">
                <Sparkles size={40} />
              </div>
              <h2 className="text-foreground bg-clip-text text-4xl font-black tracking-tight">
                S čím vám dnes mohu pomoci?
              </h2>
            </div>

            {/* Mřížka návrhů - 2 sloupce */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CHAT_SUGGESTIONS.map((suggestion) => (
                <SuggestionButton
                  key={suggestion}
                  label={suggestion}
                  onClick={handleSuggestionClick}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Input zafixovaný dole s plynulým přechodem */}
        <div className="relative z-10 shrink-0 mt-8">
          <div className="pointer-events-none absolute bottom-full left-0 h-20 w-full bg-linear-to-t from-background to-transparent" />
          <ChatInput walletId={walletId} />
        </div>
      </div>
    </div>
  );
}