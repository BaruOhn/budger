"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Edit2, MessageSquare, Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import { TEXT } from "@/components/ui/typography";
import { useServerAction } from "@/components/ui/use-server-action";
import { cn } from "@/lib/utils";

import {
  deleteAssistantConversation,
  loadAssistantConversation,
  sendAssistantMessage,
} from "../actions";
import { CHAT_SUGGESTIONS, CONVERSATION_QUERY_PARAM } from "../constants";
import type {
  AssistantChatMessage,
  AssistantConversationDetail,
  AssistantConversationListItem,
} from "../types";
import AssistantConversationModal from "./AssistantConversationModal";
import AssistantHistoryModal from "./AssistantHistoryModal";
import AssistantMessageBubble from "./AssistantMessageBubble";
import AssistantThinkingIndicator from "./AssistantThinkingIndicator";
import ChatInput from "./ChatInput";
import SuggestionButton from "./SuggestionButton";

/*
 * Zapíše otevřenou konverzaci do adresy, aby ji obnovení stránky znovu
 * otevřelo. `replaceState` jen přepíše adresu, stránka se znovu nenačte
 * a tlačítko Zpět vede ze stránky.
 */
function syncConversationUrl(conversationId: string | null) {
  const url = new URL(window.location.href);

  if (conversationId) {
    url.searchParams.set(CONVERSATION_QUERY_PARAM, conversationId);
  } else {
    url.searchParams.delete(CONVERSATION_QUERY_PARAM);
  }

  window.history.replaceState(window.history.state, "", url);
}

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
  const dialog = useDialog();
  const [conversations, setConversations] = useState(initialConversations);
  const [activeConversationId, setActiveConversationId] = useState(
    initialConversation?.id ?? null,
  );

  /*
   * Konverzace otevřená z historie, první zpráva nové konverzace ji nemění.
   * Slouží jako klíč oblasti zpráv: jiná konverzace oblast založí znovu,
   * a čtečka tak nepřečte celou její historii.
   */
  const [openedConversationId, setOpenedConversationId] = useState(
    initialConversation?.id ?? null,
  );
  const [messages, setMessages] = useState<AssistantChatMessage[]>(
    initialConversation?.messages ?? [],
  );
  const [inputValue, setInputValue] = useState("");
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const messagesViewportRef = useRef<HTMLDivElement | null>(null);

  // Odpověď Budgera ukazuje „Budger přemýšlí…“, načtení konverzace z historie jen vypne ovládání.
  const send = useServerAction();
  const load = useServerAction();
  const remove = useServerAction();
  const isChatBusy = send.isPending || load.isPending;
  const hasMessages = messages.length > 0;

  // S uloženou konverzací nebo po první zprávě má hlavička víc akcí.
  const hasOpenConversation = activeConversationId !== null || hasMessages;

  // Nová konverzace název vedle nadpisu nemá.
  const activeConversationTitle =
    conversations.find(
      (conversation) => conversation.id === activeConversationId,
    )?.title ?? null;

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
  }, [messages, send.isPending]);

  const openConversation = (
    conversation: AssistantConversationDetail | null,
  ) => {
    setActiveConversationId(conversation?.id ?? null);
    setOpenedConversationId(conversation?.id ?? null);
    setMessages(conversation?.messages ?? []);
    setInputValue("");
    syncConversationUrl(conversation?.id ?? null);
  };

  const handleNewConversation = () => {
    if (!isChatBusy) {
      openConversation(null);
      setIsHistoryOpen(false);
    }
  };

  const handleSelectConversation = (conversationId: string) => {
    // Klik na už otevřenou konverzaci jen zavře historii.
    if (conversationId === activeConversationId) {
      setIsHistoryOpen(false);
      return;
    }

    if (isChatBusy) {
      return;
    }

    void load.run(() => loadAssistantConversation(walletId, conversationId), {
      errorTitle: "Konverzaci se nepodařilo načíst",
      onSuccess: (conversation) => {
        openConversation(conversation);
        setIsHistoryOpen(false);
      },
    });
  };

  // Přejmenování pořadí konverzací nemění, konverzaci proto nahradíme na místě.
  const handleRenamed = (renamed: AssistantConversationListItem) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === renamed.id ? renamed : conversation,
      ),
    );
  };

  const handleDeleteConversation = async (conversationId: string) => {
    const shouldDelete = await dialog.confirm({
      title: "Smazat konverzaci?",
      description: "Smaže se i se všemi zprávami a už ji nepůjde obnovit.",
      tone: "danger",
      confirmLabel: "Smazat konverzaci",
      cancelLabel: "Ponechat konverzaci",
    });

    if (!shouldDelete) {
      return;
    }

    await remove.run(
      () => deleteAssistantConversation(walletId, conversationId),
      {
        errorTitle: "Konverzaci se nepodařilo smazat",
        onSuccess: () => {
          setConversations((current) =>
            current.filter(
              (conversation) => conversation.id !== conversationId,
            ),
          );
          setIsEditOpen(false);

          // Po smazání otevřené konverzace začneme novou.
          if (activeConversationId === conversationId) {
            openConversation(null);
          }
        },
      },
    );
  };

  const sendMessage = (content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent || isChatBusy || !isAvailable) {
      return;
    }

    const question: AssistantChatMessage = {
      id: `temporary-${Date.now()}`,
      role: "user",
      content: trimmedContent,
      createdAt: new Date().toISOString(),
    };

    setMessages((current) => [...current, question]);
    setInputValue("");

    void send.run(
      () =>
        sendAssistantMessage(walletId, activeConversationId, trimmedContent),
      {
        onSuccess: ({ conversation, userMessage, assistantMessage }) => {
          setActiveConversationId(conversation.id);
          syncConversationUrl(conversation.id);
          setMessages((current) => [
            ...current.filter((message) => message.id !== question.id),
            userMessage,
            assistantMessage,
          ]);

          // Po nové zprávě přesuneme konverzaci na začátek historie.
          setConversations((current) => [
            conversation,
            ...current.filter((item) => item.id !== conversation.id),
          ]);
        },

        // Otázku necháme vidět a chybu ukážeme jako odpověď Budgera.
        onError: (message) => {
          setMessages((current) => [
            ...current,
            {
              id: `error-${Date.now()}`,
              role: "assistant",
              content: message,
              createdAt: new Date().toISOString(),
            },
          ]);
        },
      },
    );
  };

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
                disabled={isChatBusy}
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
                  disabled={isChatBusy}
                  iconOnlyOnMobile
                >
                  Upravit
                </PageActionButton>
              )}

              {/* V prázdné nové konverzaci by tlačítko nic neudělalo. */}
              {hasOpenConversation && (
                <PageActionButton
                  icon={Plus}
                  onClick={handleNewConversation}
                  disabled={isChatBusy}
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
          {!hasMessages && !load.isPending && !isAvailable && (
            // Bez nastaveného AI vysvětlíme stav hned, ne až po odeslání otázky.
            <div className="mt-8 flex flex-col items-center text-center md:mt-12">
              <Image
                src="/images/budger_sad.png"
                alt=""
                width={1448}
                height={1086}
                priority
                className="h-auto w-40 md:w-48"
              />

              <h2 className={cn(TEXT.title, "mt-6 max-w-xl")}>
                Asistent zatím není zapnutý
              </h2>

              <p
                className={cn(
                  TEXT.text,
                  "mt-3 max-w-lg leading-relaxed text-foreground-muted",
                )}
              >
                Budger odpovídá pomocí jazykového modelu, který správce aplikace
                zatím nenastavil. Ostatní části aplikace fungují normálně a
                starší konverzace najdeš v Historii.
              </p>
            </div>
          )}

          {!hasMessages && !load.isPending && isAvailable && (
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
                      "rounded-blob",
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
                      "h-auto w-14",
                      "object-contain",
                      "md:w-20",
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

                <h2 className={cn(TEXT.title, "max-w-xl")}>
                  S čím ti dnes můžu pomoct?
                </h2>

                <p
                  className={cn(
                    TEXT.text,
                    "mt-3 max-w-lg leading-relaxed text-foreground-muted",
                  )}
                >
                  Zeptej se na rozpočet, výdaje, úspory nebo své finanční
                  návyky.
                </p>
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

              {send.isPending && <AssistantThinkingIndicator />}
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
          isLoading={isChatBusy}
          isDisabled={!isAvailable}
        />
      </div>

      <AssistantHistoryModal
        isOpen={isHistoryOpen}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onClose={() => setIsHistoryOpen(false)}
        onSelectConversation={handleSelectConversation}
      />

      {isEditOpen && activeConversationId && activeConversationTitle && (
        <AssistantConversationModal
          walletId={walletId}
          conversationId={activeConversationId}
          title={activeConversationTitle}
          onClose={() => setIsEditOpen(false)}
          onRenamed={handleRenamed}
          onDelete={() => handleDeleteConversation(activeConversationId)}
        />
      )}
    </div>
  );
}
