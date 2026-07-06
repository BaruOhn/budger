"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquare, Plus, Sparkles, X } from "lucide-react";
import ChatInput from "./ChatInput";
import SuggestionButton from "./SuggestionButton";
import AssistantMessageBubble from "./AssistantMessageBubble";
import AssistantConversationSidebar from "./AssistantConversationSidebar";
import { CHAT_SUGGESTIONS } from "../constants";
import {
  AssistantChatMessage,
  AssistantConversationDetail,
  AssistantConversationListItem,
} from "../types";

interface AssistantSendResponse {
  conversationId: string;
  conversation: AssistantConversationListItem;
  userMessage: AssistantChatMessage;
  assistantMessage: AssistantChatMessage;
  error?: string;
}

function upsertConversation(
  conversations: AssistantConversationListItem[],
  conversation: AssistantConversationListItem
) {
  return [
    conversation,
    ...conversations.filter((item) => item.id !== conversation.id),
  ];
}

export default function AssistantClientPage({
  walletId,
}: {
  walletId: string;
}) {
  const [conversations, setConversations] = useState<
    AssistantConversationListItem[]
  >([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isConversationsLoading, setIsConversationsLoading] = useState(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isLoading]);

  useEffect(() => {
    const loadConversations = async () => {
      setIsConversationsLoading(true);

      try {
        const response = await fetch(
          `/api/assistant/conversations?walletId=${encodeURIComponent(walletId)}`
        );

        const data = (await response.json()) as {
          conversations?: AssistantConversationListItem[];
          error?: string;
        };

        if (!response.ok || !data.conversations) {
          throw new Error(data.error || "Nepodařilo se načíst konverzace.");
        }

        setConversations(data.conversations);
      } catch (error) {
        console.error("[ASSISTANT_CONVERSATIONS_CLIENT]", error);
      } finally {
        setIsConversationsLoading(false);
      }
    };

    void loadConversations();
  }, [walletId]);

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setInputValue("");
    setIsHistoryOpen(false);
  };

  const handleSelectConversation = async (conversationId: string) => {
    if (conversationId === activeConversationId) return;

    setIsLoading(true);

    try {
      const response = await fetch(
        `/api/assistant/conversations/${encodeURIComponent(conversationId)}`
      );

      const data = (await response.json()) as {
        conversation?: AssistantConversationDetail;
        error?: string;
      };

      if (!response.ok || !data.conversation) {
        throw new Error(data.error || "Nepodařilo se načíst konverzaci.");
      }

      setActiveConversationId(data.conversation.id);
      setMessages(data.conversation.messages);
      setInputValue("");
      setIsHistoryOpen(false);
    } catch (error) {
      console.error("[ASSISTANT_CONVERSATION_DETAIL_CLIENT]", error);
      alert("Konverzaci se nepodařilo načíst.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRenameConversation = async (
    conversation: AssistantConversationListItem
  ) => {
    const title = prompt("Zadejte nový název konverzace:", conversation.title);

    if (!title?.trim()) return;

    try {
      const response = await fetch(
        `/api/assistant/conversations/${encodeURIComponent(conversation.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: title.trim(),
          }),
        }
      );

      const data = (await response.json()) as {
        conversation?: AssistantConversationListItem;
        error?: string;
      };

      const updatedConversation = data.conversation;

      if (!response.ok || !updatedConversation) {
        throw new Error(data.error || "Konverzaci se nepodařilo přejmenovat.");
      }

      setConversations((current) =>
        upsertConversation(current, updatedConversation)
      );
    } catch (error) {
      console.error("[ASSISTANT_RENAME_CLIENT]", error);
      alert("Konverzaci se nepodařilo přejmenovat.");
    }
  };

  const handleDeleteConversation = async (conversationId: string) => {
    if (!confirm("Opravdu chcete tuto konverzaci smazat?")) return;

    try {
      const response = await fetch(
        `/api/assistant/conversations/${encodeURIComponent(conversationId)}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Konverzaci se nepodařilo smazat.");
      }

      setConversations((current) =>
        current.filter((conversation) => conversation.id !== conversationId)
      );

      if (activeConversationId === conversationId) {
        handleNewConversation();
      }
    } catch (error) {
      console.error("[ASSISTANT_DELETE_CLIENT]", error);
      alert("Konverzaci se nepodařilo smazat.");
    }
  };

  const sendMessage = async (content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent || isLoading) return;

    const temporaryUserMessage: AssistantChatMessage = {
      id: `temporary-${Date.now()}`,
      role: "user",
      content: trimmedContent,
      createdAt: new Date().toISOString(),
    };

    setMessages((currentMessages) => [
      ...currentMessages,
      temporaryUserMessage,
    ]);
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          walletId,
          conversationId: activeConversationId,
          message: trimmedContent,
        }),
      });

      const data = (await response.json()) as AssistantSendResponse;

      if (!response.ok || !data.assistantMessage || !data.userMessage) {
        throw new Error(data.error || "Asistent nevrátil odpověď.");
      }

      setActiveConversationId(data.conversationId);

      setMessages((currentMessages) => [
        ...currentMessages.filter(
          (message) => message.id !== temporaryUserMessage.id
        ),
        data.userMessage,
        data.assistantMessage,
      ]);

      setConversations((currentConversations) =>
        upsertConversation(currentConversations, data.conversation)
      );
    } catch (error) {
      console.error("[ASSISTANT_CLIENT]", error);

      setMessages((currentMessages) => [
        ...currentMessages.filter(
          (message) => message.id !== temporaryUserMessage.id
        ),
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "Omlouvám se, teď se mi nepodařilo odpovědět. Zkuste to prosím znovu.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="h-[calc(100dvh-104px)] min-h-0 px-4 pb-4">
      <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-[40px] border border-border/30 bg-background/20">
        {/* Horní chat toolbar */}
        <div className="z-20 flex shrink-0 items-center justify-between border-b border-border/30 bg-background/50 px-5 py-4 backdrop-blur-md">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-foreground-muted">
              AI asistent
            </p>
            <h1 className="text-lg font-black text-foreground">
              {activeConversationId
                ? conversations.find((item) => item.id === activeConversationId)
                  ?.title ?? "Konverzace"
                : "Nová konverzace"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="flex items-center gap-2 rounded-2xl border border-border/50 bg-surface px-4 py-3 text-sm font-black text-foreground transition-all hover:border-accent/50 hover:bg-accent/5"
            >
              <MessageSquare size={18} />
              Historie
            </button>

            <button
              type="button"
              onClick={handleNewConversation}
              className="flex items-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-black text-accent-foreground transition-all hover:opacity-90 active:scale-95"
            >
              <Plus size={18} />
              Nová
            </button>
          </div>
        </div>

        {/* Chat area */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-10">
          <div className="mx-auto max-w-3xl">
            {!hasMessages && (
              <>
                <div className="mb-12 mt-16 flex flex-col items-center text-center">
                  <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-accent to-accent/60 text-white shadow-xl shadow-accent/20">
                    <Sparkles size={40} />
                  </div>

                  <h2 className="bg-clip-text text-4xl font-black tracking-tight text-foreground">
                    S čím vám dnes mohu pomoci?
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {CHAT_SUGGESTIONS.map((suggestion) => (
                    <SuggestionButton
                      key={suggestion}
                      label={suggestion}
                      onClick={sendMessage}
                    />
                  ))}
                </div>
              </>
            )}

            {hasMessages && (
              <div className="flex flex-col gap-4">
                {messages.map((message, index) => (
                  <AssistantMessageBubble
                    key={message.id ?? `${message.role}-${index}`}
                    message={message}
                  />
                ))}

                {isLoading && (
                  <div className="mr-auto rounded-3xl border border-border/40 bg-surface px-5 py-4 text-sm font-bold text-foreground-muted shadow-sm">
                    Budger přemýšlí…
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Chat input */}
        <div className="relative z-20 shrink-0">
          <div className="pointer-events-none absolute bottom-full left-0 h-20 w-full bg-linear-to-t from-background to-transparent" />

          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSend={() => sendMessage(inputValue)}
            isLoading={isLoading}
          />
        </div>

        {/* History overlay */}
        {isHistoryOpen && (
          <div className="absolute inset-0 z-40 flex bg-background/70 backdrop-blur-sm">
            <button
              type="button"
              aria-label="Zavřít historii"
              className="absolute inset-0"
              onClick={() => setIsHistoryOpen(false)}
            />

            <div className="relative z-10 h-full w-full max-w-sm p-4">
              <div className="mb-3 flex items-center justify-between rounded-3xl border border-border/40 bg-surface px-4 py-3 shadow-sm">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-foreground-muted">
                    Historie
                  </p>
                  <p className="text-sm font-black text-foreground">
                    Minulé konverzace
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsHistoryOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-background text-foreground-muted transition-colors hover:text-foreground"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="h-[calc(100%-76px)]">
                <AssistantConversationSidebar
                  conversations={conversations}
                  activeConversationId={activeConversationId}
                  isLoading={isConversationsLoading}
                  onNewConversation={handleNewConversation}
                  onSelectConversation={handleSelectConversation}
                  onRenameConversation={handleRenameConversation}
                  onDeleteConversation={handleDeleteConversation}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}