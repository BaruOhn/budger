// src/features/assistant/components/AssistantConversationList.tsx

"use client";

import {
  Edit2,
  MessageSquare,
  Trash2,
} from "lucide-react";

import type {
  AssistantConversationListItem,
} from "../types";

import { cn } from "@/lib/utils";

interface AssistantConversationListProps {
  conversations: AssistantConversationListItem[];
  activeConversationId: string | null;
  isLoading: boolean;
  onSelectConversation: (
    conversationId: string,
  ) => void;
  onRenameConversation: (
    conversation: AssistantConversationListItem,
  ) => void;
  onDeleteConversation: (
    conversationId: string,
  ) => void;
}

export default function AssistantConversationList({
  conversations,
  activeConversationId,
  isLoading,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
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
      <div
        className={cn(
          "rounded-3xl",
          "border border-dashed border-border-strong",
          "bg-surface-subtle p-6",
          "text-center",
        )}
      >
        <div
          className={cn(
            "mx-auto mb-3 flex size-11",
            "items-center justify-center",
            "rounded-3xl bg-primary-subtle",
            "text-primary",
          )}
        >
          <MessageSquare size={22} />
        </div>

        <p className="text-sm font-black text-foreground">
          Zatím žádné konverzace
        </p>

        <p className="mt-1 text-xs font-medium leading-relaxed text-foreground-muted">
          Vyber jeden z předpřipravených dotazů nebo napiš vlastní a nechej Budgera, aby ti poradil. 
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {conversations.map((conversation) => {
        const isActive =
          conversation.id === activeConversationId;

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
              onClick={() =>
                onSelectConversation(conversation.id)
              }
              aria-current={
                isActive ? "true" : undefined
              }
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
                      : [
                          "bg-surface-active",
                          "text-foreground-muted",
                        ],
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

            <div
              className={cn(
                "flex justify-end gap-1 px-3 pb-2",
                "opacity-100 transition-opacity",
                "sm:opacity-0",
                "sm:group-hover:opacity-100",
                "sm:group-focus-within:opacity-100",
              )}
            >
              <button
                type="button"
                onClick={() =>
                  onRenameConversation(conversation)
                }
                className={cn(
                  "flex size-8 items-center justify-center",
                  "rounded-3xl text-foreground-muted",
                  "transition-colors",
                  "hover:bg-primary-subtle",
                  "hover:text-primary",
                )}
                aria-label={`Přejmenovat konverzaci ${conversation.title}`}
                title="Přejmenovat"
              >
                <Edit2 size={14} />
              </button>

              <button
                type="button"
                onClick={() =>
                  onDeleteConversation(conversation.id)
                }
                className={cn(
                  "flex size-8 items-center justify-center",
                  "rounded-3xl text-foreground-muted",
                  "transition-colors",
                  "hover:bg-danger-subtle",
                  "hover:text-danger",
                )}
                aria-label={`Smazat konverzaci ${conversation.title}`}
                title="Smazat"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}