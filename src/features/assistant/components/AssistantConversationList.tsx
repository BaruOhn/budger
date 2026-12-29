"use client";

import { MessageSquare } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import IconTile from "@/components/ui/IconTile";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import type { AssistantConversationListItem } from "../types";

/**
 * Vykreslí historii konverzací. Klik konverzaci otevře, přejmenování
 * a smazání jsou v okně Upravit u otevřené konverzace.
 */
export default function AssistantConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
}: {
  conversations: AssistantConversationListItem[];
  activeConversationId: string | null;
  onSelectConversation: (conversationId: string) => void;
}) {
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
              "group rounded-surface",
              "transition-colors",
              isActive ? "bg-primary-subtle" : "hover:bg-surface-hover",
            )}
          >
            <button
              type="button"
              onClick={() => onSelectConversation(conversation.id)}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "w-full rounded-surface px-4 py-3 text-left",
                FOCUS_RING.line,
              )}
            >
              <div className="flex items-start gap-3">
                <IconTile
                  icon={MessageSquare}
                  iconSize={16}
                  className={cn(
                    "mt-0.5 size-8",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface-active text-foreground-muted",
                  )}
                />

                <div className="min-w-0 flex-1">
                  <p className={cn(TEXT.strong, "truncate text-foreground")}>
                    {conversation.title}
                  </p>

                  {conversation.lastMessagePreview && (
                    <p
                      className={cn(
                        TEXT.caption,
                        "mt-1 line-clamp-2 leading-relaxed",
                      )}
                    >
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
