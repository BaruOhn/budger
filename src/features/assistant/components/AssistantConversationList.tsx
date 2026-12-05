"use client";

import { MessageSquare } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";

import type { AssistantConversationListItem } from "../types";

import { cn } from "@/lib/utils";

interface AssistantConversationListProps {
  conversations: AssistantConversationListItem[];
  activeConversationId: string | null;
  isLoading: boolean;
  onSelectConversation: (conversationId: string) => void;
}

/**
 * Historie konverzací (rozhodnutí 27): klik na konverzaci ji otevře;
 * přejmenování a smazání jsou v okně Upravit u otevřené konverzace.
 */
export default function AssistantConversationList({
  conversations,
  activeConversationId,
  isLoading,
  onSelectConversation,
}: AssistantConversationListProps) {
  if (isLoading) {
    return (
      <p className="px-3 py-8 text-center text-sm font-bold text-foreground-muted">
        Načítám historii…
      </p>
    );
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="Zatím žádné konverzace"
        description="Vyber jeden z předpřipravených dotazů nebo napiš vlastní a nechej Budgera, aby ti poradil."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {conversations.map((conversation) => {
        const isActive = conversation.id === activeConversationId;

        return (
          <li
            key={conversation.id}
            className={cn(
              "group rounded-3xl border",
              "transition-[background-color,border-color]",
              isActive
                ? "border-primary/20 bg-primary-subtle"
                : [
                    "border-transparent",
                    "hover:border-border",
                    "hover:bg-surface-hover",
                  ],
            )}
          >
            <button
              type="button"
              onClick={() => onSelectConversation(conversation.id)}
              aria-current={isActive ? "true" : undefined}
              className="w-full px-4 py-3 text-left"
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0",
                    "items-center justify-center",
                    "rounded-3xl",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : ["bg-surface-active", "text-foreground-muted"],
                  )}
                >
                  <MessageSquare size={16} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-foreground">
                    {conversation.title}
                  </p>

                  {conversation.lastMessagePreview && (
                    <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-foreground-muted">
                      {conversation.lastMessagePreview}
                    </p>
                  )}
                </div>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
