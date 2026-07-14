// src/features/assistant/components/AssistantClientPage.tsx

"use client";

import Image from "next/image";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  MessageSquare,
  Plus,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import { cn } from "@/lib/utils";

import { CHAT_SUGGESTIONS } from "../constants";

import type {
  AssistantChatMessage,
  AssistantConversationDetail,
  AssistantConversationListItem,
} from "../types";

import AssistantHistoryModal from "./AssistantHistoryModal";
import AssistantMessageBubble from "./AssistantMessageBubble";
import AssistantThinkingIndicator from "./AssistantThinkingIndicator";
import ChatInput from "./ChatInput";
import SuggestionButton from "./SuggestionButton";

interface AssistantSendResponse {
  conversationId: string;
  conversation: AssistantConversationListItem;
  userMessage: AssistantChatMessage;
  assistantMessage: AssistantChatMessage;
  error?: string;
}

function moveConversationToTop(
  conversations: AssistantConversationListItem[],
  conversation: AssistantConversationListItem,
) {
  return [
    conversation,
    ...conversations.filter(
      (item) => item.id !== conversation.id,
    ),
  ];
}

export default function AssistantClientPage({
  walletId,
}: {
  walletId: string;
}) {
  const [
    conversations,
    setConversations,
  ] = useState<
    AssistantConversationListItem[]
  >([]);

  const [
    activeConversationId,
    setActiveConversationId,
  ] = useState<string | null>(null);

  const [
    messages,
    setMessages,
  ] = useState<AssistantChatMessage[]>([]);

  const [
    inputValue,
    setInputValue,
  ] = useState("");

  /*
   * Tyto stavy mají odlišný význam:
   *
   * isSendingMessage:
   * čekáme na odpověď Budgera a zobrazujeme
   * indikátor „Budger přemýšlí…“
   *
   * isLoadingConversation:
   * načítáme již existující konverzaci
   *
   * isConversationsLoading:
   * načítáme seznam historie
   */
  const [
    isSendingMessage,
    setIsSendingMessage,
  ] = useState(false);

  const [
    isLoadingConversation,
    setIsLoadingConversation,
  ] = useState(false);

  const [
    isConversationsLoading,
    setIsConversationsLoading,
  ] = useState(true);

  const [
    isHistoryOpen,
    setIsHistoryOpen,
  ] = useState(false);

  const messagesViewportRef =
    useRef<HTMLDivElement | null>(null);

  const hasMessages = messages.length > 0;

  const isChatBusy =
    isSendingMessage ||
    isLoadingConversation;

  const activeConversationTitle =
    useMemo(() => {
      if (!activeConversationId) {
        return "Nová konverzace";
      }

      return (
        conversations.find(
          (conversation) =>
            conversation.id ===
            activeConversationId,
        )?.title ?? "Konverzace"
      );
    }, [
      activeConversationId,
      conversations,
    ]);

  /*
   * Automaticky posouváme pouze viewport zpráv.
   *
   * Nepoužíváme scrollIntoView(), protože ten může
   * posunout i nadřazený layout nebo celou stránku.
   */
  useEffect(() => {
    const viewport =
      messagesViewportRef.current;

    if (!viewport) {
      return;
    }

    const animationFrameId =
      window.requestAnimationFrame(() => {
        if (messages.length === 0) {
          viewport.scrollTo({
            top: 0,
            behavior: "auto",
          });

          return;
        }

        viewport.scrollTo({
          top: viewport.scrollHeight,
          behavior: "smooth",
        });
      });

    return () => {
      window.cancelAnimationFrame(
        animationFrameId,
      );
    };
  }, [
    messages,
    isSendingMessage,
  ]);

  /*
   * Načtení seznamu předchozích konverzací.
   */
  useEffect(() => {
    const abortController =
      new AbortController();

    const loadConversations =
      async () => {
        setIsConversationsLoading(true);

        try {
          const response = await fetch(
            `/api/assistant/conversations?walletId=${encodeURIComponent(
              walletId,
            )}`,
            {
              signal:
                abortController.signal,
            },
          );

          const data =
            (await response.json()) as {
              conversations?: AssistantConversationListItem[];
              error?: string;
            };

          if (
            !response.ok ||
            !data.conversations
          ) {
            throw new Error(
              data.error ||
                "Nepodařilo se načíst konverzace.",
            );
          }

          setConversations(
            data.conversations,
          );
        } catch (error) {
          if (
            error instanceof DOMException &&
            error.name === "AbortError"
          ) {
            return;
          }

          console.error(
            "[ASSISTANT_CONVERSATIONS_CLIENT]",
            error,
          );
        } finally {
          if (
            !abortController.signal.aborted
          ) {
            setIsConversationsLoading(
              false,
            );
          }
        }
      };

    void loadConversations();

    return () => {
      abortController.abort();
    };
  }, [walletId]);

  const handleNewConversation = () => {
    if (isChatBusy) {
      return;
    }

    setActiveConversationId(null);
    setMessages([]);
    setInputValue("");
    setIsHistoryOpen(false);
  };

  const handleSelectConversation =
    async (
      conversationId: string,
    ) => {
      /*
       * Kliknutí na již aktivní konverzaci
       * pouze zavře historii.
       */
      if (
        conversationId ===
        activeConversationId
      ) {
        setIsHistoryOpen(false);
        return;
      }

      if (isSendingMessage) {
        return;
      }

      setIsLoadingConversation(true);

      try {
        const response = await fetch(
          `/api/assistant/conversations/${encodeURIComponent(
            conversationId,
          )}`,
        );

        const data =
          (await response.json()) as {
            conversation?: AssistantConversationDetail;
            error?: string;
          };

        if (
          !response.ok ||
          !data.conversation
        ) {
          throw new Error(
            data.error ||
              "Nepodařilo se načíst konverzaci.",
          );
        }

        setActiveConversationId(
          data.conversation.id,
        );

        setMessages(
          data.conversation.messages,
        );

        setInputValue("");
        setIsHistoryOpen(false);
      } catch (error) {
        console.error(
          "[ASSISTANT_CONVERSATION_DETAIL_CLIENT]",
          error,
        );

        window.alert(
          "Konverzaci se nepodařilo načíst.",
        );
      } finally {
        setIsLoadingConversation(false);
      }
    };

  const handleRenameConversation =
    async (
      conversation: AssistantConversationListItem,
    ) => {
      const title = window.prompt(
        "Zadejte nový název konverzace:",
        conversation.title,
      );

      const normalizedTitle =
        title?.trim();

      if (!normalizedTitle) {
        return;
      }

      try {
        const response = await fetch(
          `/api/assistant/conversations/${encodeURIComponent(
            conversation.id,
          )}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              title: normalizedTitle,
            }),
          },
        );

        const data =
          (await response.json()) as {
            conversation?: AssistantConversationListItem;
            error?: string;
          };

        if (
          !response.ok ||
          !data.conversation
        ) {
          throw new Error(
            data.error ||
              "Konverzaci se nepodařilo přejmenovat.",
          );
        }

        /*
         * Přejmenování nemění pořadí konverzací.
         * Proto zde nepoužíváme
         * moveConversationToTop().
         */
        setConversations(
          (currentConversations) =>
            currentConversations.map(
              (currentConversation) =>
                currentConversation.id ===
                data.conversation?.id
                  ? data.conversation
                  : currentConversation,
            ),
        );
      } catch (error) {
        console.error(
          "[ASSISTANT_RENAME_CLIENT]",
          error,
        );

        window.alert(
          "Konverzaci se nepodařilo přejmenovat.",
        );
      }
    };

  const handleDeleteConversation =
    async (
      conversationId: string,
    ) => {
      const shouldDelete =
        window.confirm(
          "Opravdu chcete tuto konverzaci smazat?",
        );

      if (!shouldDelete) {
        return;
      }

      try {
        const response = await fetch(
          `/api/assistant/conversations/${encodeURIComponent(
            conversationId,
          )}`,
          {
            method: "DELETE",
          },
        );

        if (!response.ok) {
          throw new Error(
            "Konverzaci se nepodařilo smazat.",
          );
        }

        setConversations(
          (currentConversations) =>
            currentConversations.filter(
              (conversation) =>
                conversation.id !==
                conversationId,
            ),
        );

        /*
         * Pokud mažeme právě otevřenou
         * konverzaci, resetujeme chat.
         *
         * Historii zde nezavíráme, aby uživatel
         * mohl rovnou vybrat jinou konverzaci.
         */
        if (
          activeConversationId ===
          conversationId
        ) {
          setActiveConversationId(null);
          setMessages([]);
          setInputValue("");
        }
      } catch (error) {
        console.error(
          "[ASSISTANT_DELETE_CLIENT]",
          error,
        );

        window.alert(
          "Konverzaci se nepodařilo smazat.",
        );
      }
    };

  const sendMessage = async (
    content: string,
  ) => {
    const trimmedContent =
      content.trim();

    if (
      !trimmedContent ||
      isChatBusy
    ) {
      return;
    }

    const temporaryUserMessage: AssistantChatMessage =
      {
        id: `temporary-${Date.now()}`,
        role: "user",
        content: trimmedContent,
        createdAt:
          new Date().toISOString(),
      };

    setMessages(
      (currentMessages) => [
        ...currentMessages,
        temporaryUserMessage,
      ],
    );

    setInputValue("");
    setIsSendingMessage(true);

    try {
      const response = await fetch(
        "/api/assistant",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            walletId,
            conversationId:
              activeConversationId,
            message: trimmedContent,
          }),
        },
      );

      const data =
        (await response.json()) as
          AssistantSendResponse;

      if (
        !response.ok ||
        !data.conversationId ||
        !data.conversation ||
        !data.userMessage ||
        !data.assistantMessage
      ) {
        throw new Error(
          data.error ||
            "Asistent nevrátil odpověď.",
        );
      }

      setActiveConversationId(
        data.conversationId,
      );

      setMessages(
        (currentMessages) => [
          ...currentMessages.filter(
            (message) =>
              message.id !==
              temporaryUserMessage.id,
          ),
          data.userMessage,
          data.assistantMessage,
        ],
      );

      /*
       * Po nové zprávě přesuneme konverzaci
       * na začátek historie.
       */
      setConversations(
        (currentConversations) =>
          moveConversationToTop(
            currentConversations,
            data.conversation,
          ),
      );
    } catch (error) {
      console.error(
        "[ASSISTANT_CLIENT]",
        error,
      );

      /*
       * Uživatelskou zprávu ponecháme viditelnou,
       * aby bylo zřejmé, na co se odpověď
       * nepodařila získat.
       */
      setMessages(
        (currentMessages) => [
          ...currentMessages.filter(
            (message) =>
              message.id !==
              temporaryUserMessage.id,
          ),
          temporaryUserMessage,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content:
              "Omlouvám se, teď se mi nepodařilo odpovědět. Zkuste to prosím znovu.",
            createdAt:
              new Date().toISOString(),
          },
        ],
      );
    } finally {
      setIsSendingMessage(false);
    }
  };

  return (
    <div
      className={cn(
        "flex h-full min-h-0",
        "flex-col overflow-hidden",
        "bg-background",
      )}
    >
      {/*
       * PageHeader není součástí scrollovací
       * oblasti.
       *
       * Používáme již existující rightContent,
       * takže není potřeba přidávat nový prop
       * actions.
       */}
      <div className="shrink-0 px-5">
        <PageHeader
          label="AI asistent"
          title={
            activeConversationTitle
          }
          rightContent={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setIsHistoryOpen(true)
                }
                disabled={isChatBusy}
                aria-label="Otevřít historii konverzací"
                className={cn(
                  "flex items-center gap-2",
                  "rounded-3xl",
                  "border border-border",
                  "bg-surface-subtle",
                  "px-4 py-3",
                  "text-sm font-black",
                  "text-foreground",
                  "transition-[background-color,border-color,opacity]",
                  "hover:border-primary/20",
                  "hover:bg-primary-subtle",
                  "disabled:cursor-not-allowed",
                  "disabled:opacity-50",
                  "disabled:hover:border-border",
                  "disabled:hover:bg-surface-subtle",
                )}
              >
                <MessageSquare
                  size={18}
                  aria-hidden="true"
                />

                <span className="hidden sm:inline">
                  Historie
                </span>
              </button>

              <button
                type="button"
                onClick={
                  handleNewConversation
                }
                disabled={isChatBusy}
                aria-label="Vytvořit novou konverzaci"
                className={cn(
                  "flex items-center gap-2",
                  "rounded-3xl",
                  "bg-primary",
                  "px-4 py-3",
                  "text-sm font-black",
                  "text-primary-foreground",
                  "transition-[transform,background-color,opacity]",
                  "hover:bg-primary-hover",
                  "active:scale-95",
                  "disabled:cursor-not-allowed",
                  "disabled:opacity-50",
                  "disabled:active:scale-100",
                  "disabled:hover:bg-primary",
                )}
              >
                <Plus
                  size={18}
                  aria-hidden="true"
                />

                <span className="hidden sm:inline">
                  Nová konverzace
                </span>
              </button>
            </div>
          }
        />
      </div>

      {/*
       * Jediná scrollovatelná část celé
       * komponenty.
       *
       * Header ani input se neposouvají.
       */}
      <div
        ref={messagesViewportRef}
        className={cn(
          "min-h-0 flex-1",
          "overflow-y-auto",
          "overscroll-contain",
          "bg-background",
          "px-4 pb-10 pt-6",
        )}
      >
        <div className="mx-auto max-w-3xl">
          {!hasMessages && (
            <>
              <div className="mb-12 mt-8 flex flex-col items-center text-center md:mt-12">
                <div className="relative mb-6">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none",
                      "absolute left-1/2 top-1/2",
                      "h-[82%] w-[92%]",
                      "-translate-x-1/2",
                      "-translate-y-1/2",
                      "rotate-[-7deg]",
                      "rounded-[45%_55%_48%_52%/55%_44%_56%_45%]",
                      "bg-secondary-subtle",
                    )}
                  />

                  <Image
                    src="/images/budger_logo.png"
                    alt=""
                    width={100}
                    height={100}
                    priority
                    className={cn(
                      "relative z-10",
                      "h-auto w-10",
                      "object-contain",
                      "md:w-14",
                    )}
                  />

                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -right-2 -top-2",
                      "size-6 rounded-full",
                      "border-4 border-background",
                      "bg-accent",
                    )}
                  />
                </div>

                <h2 className="max-w-xl text-3xl font-black tracking-tight text-foreground md:text-4xl">
                  S čím vám dnes mohu
                  pomoci?
                </h2>

                <p className="mt-3 max-w-lg text-sm font-medium leading-relaxed text-foreground-muted">
                  Zeptejte se na rozpočet,
                  výdaje, úspory nebo své
                  finanční návyky.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CHAT_SUGGESTIONS.map(
                  (suggestion) => (
                    <SuggestionButton
                      key={suggestion}
                      label={suggestion}
                      onClick={
                        sendMessage
                      }
                    />
                  ),
                )}
              </div>
            </>
          )}

          {hasMessages && (
            <div className="flex flex-col gap-4">
              {messages.map(
                (message, index) => (
                  <AssistantMessageBubble
                    key={
                      message.id ??
                      `${message.role}-${index}`
                    }
                    message={message}
                  />
                ),
              )}

              {isSendingMessage && (
                <AssistantThinkingIndicator />
              )}
            </div>
          )}
        </div>
      </div>

      {/*
       * ChatInput je mimo scrollovací část.
       * Díky shrink-0 zůstává stále u spodního
       * okraje dostupné výšky komponenty.
       */}
      <div
        className={cn(
          "relative z-20 shrink-0",
          "border-t border-border/50",
          "bg-background",
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none",
            "absolute bottom-full left-0",
            "h-16 w-full",
            "bg-linear-to-t",
            "from-background",
            "to-transparent",
          )}
        />

        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSend={() =>
            void sendMessage(
              inputValue,
            )
          }
          isLoading={isChatBusy}
        />
      </div>

      <AssistantHistoryModal
        isOpen={isHistoryOpen}
        conversations={conversations}
        activeConversationId={
          activeConversationId
        }
        isLoading={
          isConversationsLoading
        }
        onClose={() =>
          setIsHistoryOpen(false)
        }
        onSelectConversation={
          handleSelectConversation
        }
        onRenameConversation={
          handleRenameConversation
        }
        onDeleteConversation={
          handleDeleteConversation
        }
      />
    </div>
  );
}