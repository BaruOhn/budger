"use client";

import { useEffect, useRef, useState } from "react";
import { Edit2, MessageSquare, Plus } from "lucide-react";

import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import type {
  AssistantConversationDetail,
  AssistantConversationListItem,
} from "../types";
import { useAssistantChat } from "../use-assistant-chat";
import AssistantConversationModal from "./AssistantConversationModal";
import AssistantHistoryModal from "./AssistantHistoryModal";
import AssistantMessageBubble from "./AssistantMessageBubble";
import AssistantThinkingIndicator from "./AssistantThinkingIndicator";
import AssistantUnavailable from "./AssistantUnavailable";
import AssistantWelcome from "./AssistantWelcome";
import ChatInput from "./ChatInput";

/**
 * Vykreslí stránku Asistent: konverzaci s Budgerem, pole pro zprávu,
 * historii konverzací a bez nastaveného AI vysvětlení.
 */
export default function AssistantClientPage({
  walletId,
  isAvailable,
  initialConversations,
  initialConversation,
}: {
  walletId: string;
  // Bez nastaveného AI ukážeme jen vysvětlení a pole vypneme.
  isAvailable: boolean;
  initialConversations: AssistantConversationListItem[];
  initialConversation: AssistantConversationDetail | null;
}) {
  const {
    conversations,
    messages,
    inputValue,
    activeConversationId,
    openedConversationId,
    activeConversationTitle,
    isAnswering,
    isLoadingConversation,
    isBusy,
    setInputValue,
    sendMessage,
    startNewConversation,
    selectConversation,
    replaceConversation,
    deleteConversation,
  } = useAssistantChat({
    walletId,
    isAvailable,
    initialConversations,
    initialConversation,
  });
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const messagesViewportRef = useRef<HTMLDivElement | null>(null);

  const hasMessages = messages.length > 0;

  // S uloženou konverzací nebo po první zprávě má hlavička víc akcí.
  const hasOpenConversation = activeConversationId !== null || hasMessages;

  const closeHistory = () => setIsHistoryOpen(false);
  const closeEdit = () => setIsEditOpen(false);

  /*
   * Posouváme jen oblast zpráv. `scrollIntoView()` by mohl posunout
   * i nadřazený layout nebo celou stránku.
   */
  useEffect(() => {
    const viewport = messagesViewportRef.current;

    if (!viewport) {
      return;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      if (messages.length === 0) {
        viewport.scrollTo({ top: 0, behavior: "auto" });

        return;
      }

      viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [messages, isAnswering]);

  return (
    <div
      // Layout dá stránce s `data-full-height` celou výšku obsahu.
      data-full-height
      /*
       * Bez `overflow-hidden`, hlavička sahá zápornými okraji až ke krajům
       * `main` a byla by oříznutá. Posouvá se jen oblast zpráv níže.
       */
      className="flex h-full min-h-0 flex-col bg-background"
    >
      {/* Nadpis je název stránky, název otevřené konverzace stojí vedle něj. */}
      <div className="shrink-0">
        <PageHeader
          title="Asistent"
          // Stránka se neposouvá, posouvá se jen oblast zpráv.
          coverOnScroll={false}
          titleAddon={
            activeConversationTitle && (
              <span
                className={cn(
                  TEXT.strong,
                  // Na užší obrazovce by z názvu zbylo pár písmen, je i v Historii.
                  "min-w-0 truncate rounded-full bg-surface-subtle px-3 py-1 text-foreground-muted max-lg:hidden",
                )}
              >
                {activeConversationTitle}
              </span>
            )
          }
          rightContent={
            /*
             * Stránka nemá plovoucí tlačítko, akce proto necháme i na mobilu:
             * samotnou Historii s textem (`inline-flex` přepíše skrytí),
             * víc akcí jako kulaté ikony.
             */
            <PageActions>
              <PageActionButton
                icon={MessageSquare}
                variant="secondary"
                onClick={() => setIsHistoryOpen(true)}
                disabled={isBusy}
                iconOnlyOnMobile={hasOpenConversation}
                className={hasOpenConversation ? undefined : "inline-flex"}
              >
                Historie
              </PageActionButton>

              {activeConversationId && activeConversationTitle && (
                <PageActionButton
                  icon={Edit2}
                  variant="secondary"
                  onClick={() => setIsEditOpen(true)}
                  disabled={isBusy}
                  iconOnlyOnMobile
                >
                  Upravit
                </PageActionButton>
              )}

              {/* V prázdné nové konverzaci by tlačítko nic neudělalo. */}
              {hasOpenConversation && (
                <PageActionButton
                  icon={Plus}
                  onClick={startNewConversation}
                  disabled={isBusy}
                  iconOnlyOnMobile
                >
                  Nová konverzace
                </PageActionButton>
              )}
            </PageActions>
          }
        />
      </div>

      {/* Jediná posouvatelná část stránky, hlavička ani pole se neposouvají. */}
      <div
        ref={messagesViewportRef}
        className={cn(
          "min-h-0 flex-1",
          "overflow-y-auto",
          "overscroll-contain",
          "bg-background",
          "pr-4 pb-10 pt-6",
          /*
           * Místo pro posuvník vyhradíme stále, zprávy se při přibývání
           * neposunou a nejsou širší než pole pro zprávu pod nimi.
           */
          "[scrollbar-gutter:stable]",
        )}
      >
        <div
          className={cn(
            "mx-auto max-w-3xl",
            /*
             * Úvod nové konverzace dáme svisle na střed mezi hlavičku a pole,
             * nahoře byl příliš vysoko a u pole příliš nízko.
             */
            !hasMessages && "flex min-h-full flex-col justify-center",
          )}
        >
          {!hasMessages &&
            !isLoadingConversation &&
            (isAvailable ? (
              <AssistantWelcome onSuggestionClick={sendMessage} />
            ) : (
              <AssistantUnavailable />
            ))}

          {hasMessages && (
            <div className="flex flex-col gap-4">
              {/* Novou odpověď v oblasti `log` čtečka sama přečte. */}
              <div
                key={openedConversationId}
                role="log"
                aria-label="Konverzace"
                className="flex flex-col gap-4"
              >
                {messages.map((message, index) => (
                  <AssistantMessageBubble
                    key={message.id ?? `${message.role}-${index}`}
                    message={message}
                  />
                ))}
              </div>

              {isAnswering && <AssistantThinkingIndicator />}
            </div>
          )}
        </div>
      </div>

      {/* Pole je mimo posouvanou část, `shrink-0` ho drží u spodního okraje. */}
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
          onSend={() => sendMessage(inputValue)}
          isLoading={isBusy}
          isDisabled={!isAvailable}
        />
      </div>

      {isHistoryOpen && (
        <AssistantHistoryModal
          conversations={conversations}
          activeConversationId={activeConversationId}
          onClose={closeHistory}
          onSelectConversation={(id) => selectConversation(id, closeHistory)}
        />
      )}

      {isEditOpen && activeConversationId && activeConversationTitle && (
        <AssistantConversationModal
          walletId={walletId}
          conversationId={activeConversationId}
          title={activeConversationTitle}
          onClose={closeEdit}
          onRenamed={replaceConversation}
          onDelete={() => deleteConversation(activeConversationId, closeEdit)}
        />
      )}
    </div>
  );
}
