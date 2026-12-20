"use client";

import Image from "next/image";

import { useEffect, useMemo, useRef, useState } from "react";

import { Edit2, MessageSquare, Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import { cn } from "@/lib/utils";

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
import { TEXT } from "@/components/ui/typography";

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
    ...conversations.filter((item) => item.id !== conversation.id),
  ];
}

/*
 * Otevřená konverzace v adrese (?konverzace=…), aby ji obnovení stránky
 * znovu otevřelo (rozhodnuto 4. 12. 2026). replaceState jen přepíše
 * adresu – stránka se znovu nenačítá a tlačítko Zpět vede ze stránky.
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

async function fetchConversation(
  conversationId: string,
  signal?: AbortSignal,
): Promise<AssistantConversationDetail> {
  const response = await fetch(
    `/api/assistant/conversations/${encodeURIComponent(conversationId)}`,
    { signal },
  );

  const data = (await response.json()) as {
    conversation?: AssistantConversationDetail;
    error?: string;
  };

  if (!response.ok || !data.conversation) {
    throw new Error(data.error || "Nepodařilo se načíst konverzaci.");
  }

  return data.conversation;
}

export default function AssistantClientPage({
  walletId,
  isAvailable,
  initialConversationId,
}: {
  walletId: string;

  // AI je nastavené v .env (bez něj jen informace a vypnuté pole).
  isAvailable: boolean;

  // Konverzace z adresy stránky.
  initialConversationId: string | null;
}) {
  const dialog = useDialog();

  const [conversations, setConversations] = useState<
    AssistantConversationListItem[]
  >([]);

  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);

  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);

  const [inputValue, setInputValue] = useState("");

  /*
   * Tyto stavy mají odlišný význam:
   *
   * isSendingMessage:
   * čekáme na odpověď Budgera a zobrazujeme
   * indikátor „Budger přemýšlí…“
   *
   * isLoadingConversation:
   * načítáme již existující konverzaci (i tu z adresy
   * hned po otevření stránky)
   *
   * isConversationsLoading:
   * načítáme seznam historie
   */
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const [isLoadingConversation, setIsLoadingConversation] = useState(
    initialConversationId !== null,
  );

  const [isConversationsLoading, setIsConversationsLoading] = useState(true);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const messagesViewportRef = useRef<HTMLDivElement | null>(null);

  const hasMessages = messages.length > 0;

  // Uložená konverzace nebo už padla první zpráva – pak má hlavička víc akcí.
  const hasOpenConversation = activeConversationId !== null || hasMessages;

  const isChatBusy = isSendingMessage || isLoadingConversation;

  // Okno Upravit u otevřené konverzace (přejmenování, smazání).
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Název otevřené konverzace vedle nadpisu; nová konverzace žádný nemá.
  const activeConversationTitle = useMemo(() => {
    if (!activeConversationId) {
      return null;
    }

    return (
      conversations.find(
        (conversation) => conversation.id === activeConversationId,
      )?.title ?? null
    );
  }, [activeConversationId, conversations]);

  /*
   * Automaticky posouváme pouze viewport zpráv.
   *
   * Nepoužíváme scrollIntoView(), protože ten může
   * posunout i nadřazený layout nebo celou stránku.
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
  }, [messages, isSendingMessage]);

  /*
   * Načtení seznamu předchozích konverzací.
   */
  useEffect(() => {
    const abortController = new AbortController();

    const loadConversations = async () => {
      setIsConversationsLoading(true);

      try {
        const response = await fetch(
          `/api/assistant/conversations?walletId=${encodeURIComponent(
            walletId,
          )}`,
          { signal: abortController.signal },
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
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        console.error("[ASSISTANT_CONVERSATIONS_CLIENT]", error);
      } finally {
        if (!abortController.signal.aborted) {
          setIsConversationsLoading(false);
        }
      }
    };

    void loadConversations();

    return () => {
      abortController.abort();
    };
  }, [walletId]);

  /*
   * Konverzace z adresy se otevře jen jednou při načtení stránky.
   * Cizí nebo smazaná konverzace (server ji nevrátí) tiše vede na
   * novou konverzaci a parametr z adresy zmizí.
   */
  useEffect(() => {
    if (!initialConversationId) {
      return;
    }

    const abortController = new AbortController();

    fetchConversation(initialConversationId, abortController.signal)
      .then((conversation) => {
        setActiveConversationId(conversation.id);
        setMessages(conversation.messages);
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        syncConversationUrl(null);
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setIsLoadingConversation(false);
        }
      });

    return () => {
      abortController.abort();
    };
  }, [initialConversationId]);

  const handleNewConversation = () => {
    if (isChatBusy) {
      return;
    }

    setActiveConversationId(null);
    setMessages([]);
    setInputValue("");
    setIsHistoryOpen(false);
    syncConversationUrl(null);
  };

  const handleSelectConversation = async (conversationId: string) => {
    /*
     * Kliknutí na již aktivní konverzaci
     * pouze zavře historii.
     */
    if (conversationId === activeConversationId) {
      setIsHistoryOpen(false);
      return;
    }

    if (isSendingMessage) {
      return;
    }

    setIsLoadingConversation(true);

    try {
      const conversation = await fetchConversation(conversationId);

      setActiveConversationId(conversation.id);
      syncConversationUrl(conversation.id);

      setMessages(conversation.messages);

      setInputValue("");
      setIsHistoryOpen(false);
    } catch (error) {
      console.error("[ASSISTANT_CONVERSATION_DETAIL_CLIENT]", error);

      await dialog.alert({
        title: "Konverzaci se nepodařilo načíst",
        description: "Zkus to prosím znovu.",
        tone: "danger",
      });
    } finally {
      setIsLoadingConversation(false);
    }
  };

  // Přejmenování z okna Upravit; vrací chybu k zobrazení, nebo null.
  const renameActiveConversation = async (
    normalizedTitle: string,
  ): Promise<string | null> => {
    if (!activeConversationId) {
      return "Není otevřená žádná konverzace.";
    }

    try {
      const response = await fetch(
        `/api/assistant/conversations/${encodeURIComponent(activeConversationId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: normalizedTitle }),
        },
      );

      const data = (await response.json()) as {
        conversation?: AssistantConversationListItem;
        error?: string;
      };

      if (!response.ok || !data.conversation) {
        throw new Error(data.error || "Konverzaci se nepodařilo přejmenovat.");
      }

      /*
       * Přejmenování nemění pořadí konverzací.
       * Proto zde nepoužíváme
       * moveConversationToTop().
       */
      setConversations((currentConversations) =>
        currentConversations.map((currentConversation) =>
          currentConversation.id === data.conversation?.id
            ? data.conversation
            : currentConversation,
        ),
      );

      return null;
    } catch (error) {
      console.error("[ASSISTANT_RENAME_CLIENT]", error);

      return "Konverzaci se nepodařilo přejmenovat. Zkus to prosím znovu.";
    }
  };

  // Vrací, zda se smazalo – okno úpravy se pak zavře.
  const handleDeleteConversation = async (
    conversationId: string,
  ): Promise<boolean> => {
    const shouldDelete = await dialog.confirm({
      title: "Smazat konverzaci?",
      description: "Smaže se i se všemi zprávami a už ji nepůjde obnovit.",
      tone: "danger",
      confirmLabel: "Smazat konverzaci",
      cancelLabel: "Ponechat konverzaci",
    });

    if (!shouldDelete) {
      return false;
    }

    try {
      const response = await fetch(
        `/api/assistant/conversations/${encodeURIComponent(conversationId)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error("Konverzaci se nepodařilo smazat.");
      }

      setConversations((currentConversations) =>
        currentConversations.filter(
          (conversation) => conversation.id !== conversationId,
        ),
      );

      /*
       * Mažeme otevřenou konverzaci (okno Upravit) – chat se vrátí
       * na začátek nové konverzace.
       */
      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
        setMessages([]);
        setInputValue("");
        syncConversationUrl(null);
      }

      return true;
    } catch (error) {
      console.error("[ASSISTANT_DELETE_CLIENT]", error);

      await dialog.alert({
        title: "Konverzaci se nepodařilo smazat",
        description: "Zkus to prosím znovu.",
        tone: "danger",
      });

      return false;
    }
  };

  const sendMessage = async (content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent || isChatBusy || !isAvailable) {
      return;
    }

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
    setIsSendingMessage(true);

    // Srozumitelná zpráva ze serveru (např. „AI asistent zatím není nastavený“).
    let serverErrorMessage: string | undefined;

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletId,
          conversationId: activeConversationId,
          message: trimmedContent,
        }),
      });

      const data = (await response.json()) as AssistantSendResponse;

      if (
        !response.ok ||
        !data.conversationId ||
        !data.conversation ||
        !data.userMessage ||
        !data.assistantMessage
      ) {
        serverErrorMessage = data.error;

        throw new Error(data.error || "Asistent nevrátil odpověď.");
      }

      setActiveConversationId(data.conversationId);
      syncConversationUrl(data.conversationId);

      setMessages((currentMessages) => [
        ...currentMessages.filter(
          (message) => message.id !== temporaryUserMessage.id,
        ),
        data.userMessage,
        data.assistantMessage,
      ]);

      /*
       * Po nové zprávě přesuneme konverzaci
       * na začátek historie.
       */
      setConversations((currentConversations) =>
        moveConversationToTop(currentConversations, data.conversation),
      );
    } catch (error) {
      console.error("[ASSISTANT_CLIENT]", error);

      /*
       * Uživatelskou zprávu ponecháme viditelnou,
       * aby bylo zřejmé, na co se odpověď
       * nepodařila získat.
       */
      setMessages((currentMessages) => [
        ...currentMessages.filter(
          (message) => message.id !== temporaryUserMessage.id,
        ),
        temporaryUserMessage,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            serverErrorMessage ??
            "Omlouvám se, teď se mi nepodařilo odpovědět. Zkus to prosím znovu.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  return (
    <div
      // Stránka na celou výšku obsahu (layout jí dá `h-full`, FE-1).
      data-full-height
      /*
       * Bez `overflow-hidden`: hlavička (rám aplikace) sahá zápornými
       * okraji až ke krajům `main` a oříznutá by byla. Posouvá se jen
       * oblast zpráv níže (vlastní `overflow-y-auto`).
       */
      className="flex h-full min-h-0 flex-col bg-background"
    >
      {/*
       * PageHeader není součástí scrollovací oblasti.
       * Nadpis je název stránky (rozhodnutí 16), název
       * otevřené konverzace je vedle něj.
       */}
      <div className="shrink-0">
        <PageHeader
          title="Asistent"
          // Stránka se neposouvá (jen oblast zpráv) – plátno nepřejíždí.
          coverOnScroll={false}
          titleAddon={
            activeConversationTitle && (
              <span
                className={cn(
                  TEXT.strong,
                  // Na mobilu a tabletu se vedle akcí nevejde, zbylo by
                  // z něj pár písmen (název je i v Historii).
                  "min-w-0 truncate rounded-full bg-surface-subtle px-3 py-1 text-foreground-muted max-lg:hidden",
                )}
              >
                {activeConversationTitle}
              </span>
            )
          }
          rightContent={
            /*
             * Stránka nemá plovoucí tlačítko, proto jsou akce vidět
             * i na mobilu: samotná Historie s textem (`inline-flex`
             * přepíše skrytí), víc akcí jako kulaté ikony.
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

              {/* Úprava otevřené konverzace (rozhodnutí 27). */}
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

              {/*
               * Jen když je otevřená uložená konverzace nebo už padla
               * první zpráva – v prázdné nové konverzaci by nic nedělalo.
               */}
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
          "pr-4 pb-10 pt-6",
          /*
           * Místo pro posuvník je vyhrazené stále – zprávy se při
           * přibývání neposunou a nejsou nikdy širší než pole pro
           * zprávu pod nimi (na systémech s překryvným posuvníkem 0).
           */
          "[scrollbar-gutter:stable]",
        )}
      >
        <div
          className={cn(
            "mx-auto max-w-3xl",
            /*
             * Nová konverzace (15. 12. 2026): úvod a návrhy otázek svisle
             * na středu mezi hlavičkou a polem pro zprávu – nahoře pod
             * hlavičkou byly příliš vysoko, přisunuté k poli příliš
             * nízko. Na nízké obrazovce se obsah posouvá od začátku.
             */
            !hasMessages && "flex min-h-full flex-col justify-center",
          )}
        >
          {!hasMessages && !isLoadingConversation && !isAvailable && (
            /*
             * Bez nastaveného AI rovnou vysvětlení místo návrhů
             * (dřív se to uživatel dozvěděl až po odeslání otázky).
             */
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

          {!hasMessages && !isLoadingConversation && isAvailable && (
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
                      // Větší logo (15. 12. 2026): 56 px, od tabletu 80 px.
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

                {/* Tykání podle rozhodnutí 24. */}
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
              {messages.map((message, index) => (
                <AssistantMessageBubble
                  key={message.id ?? `${message.role}-${index}`}
                  message={message}
                />
              ))}

              {isSendingMessage && <AssistantThinkingIndicator />}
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
          onSend={() => void sendMessage(inputValue)}
          isLoading={isChatBusy}
          isDisabled={!isAvailable}
        />
      </div>

      <AssistantHistoryModal
        isOpen={isHistoryOpen}
        conversations={conversations}
        activeConversationId={activeConversationId}
        isLoading={isConversationsLoading}
        onClose={() => setIsHistoryOpen(false)}
        onSelectConversation={handleSelectConversation}
      />

      {isEditOpen && activeConversationId && activeConversationTitle && (
        <AssistantConversationModal
          title={activeConversationTitle}
          onClose={() => setIsEditOpen(false)}
          onRename={renameActiveConversation}
          onDelete={async () => {
            if (await handleDeleteConversation(activeConversationId)) {
              setIsEditOpen(false);
            }
          }}
        />
      )}
    </div>
  );
}
