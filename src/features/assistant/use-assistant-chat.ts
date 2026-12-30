"use client";

import { useState } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import { useServerAction } from "@/components/ui/use-server-action";

import {
  deleteAssistantConversation,
  loadAssistantConversation,
  sendAssistantMessage,
} from "./actions";
import { CONVERSATION_QUERY_PARAM } from "./constants";
import type {
  AssistantChatMessage,
  AssistantConversationDetail,
  AssistantConversationListItem,
} from "./types";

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

interface UseAssistantChatParams {
  walletId: string;
  isAvailable: boolean;
  initialConversations: AssistantConversationListItem[];
  initialConversation: AssistantConversationDetail | null;
}

/**
 * Vrátí stav a akce stránky Asistent: otevřenou konverzaci se zprávami,
 * historii, rozepsanou zprávu a odeslání, otevření, přejmenování
 * a smazání konverzace.
 */
export function useAssistantChat({
  walletId,
  isAvailable,
  initialConversations,
  initialConversation,
}: UseAssistantChatParams) {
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

  // Odpověď Budgera ukazuje „Budger přemýšlí…“, načtení konverzace z historie jen vypne ovládání.
  const send = useServerAction();
  const load = useServerAction();
  const remove = useServerAction();
  const isBusy = send.isPending || load.isPending;

  const openConversation = (
    conversation: AssistantConversationDetail | null,
  ) => {
    setActiveConversationId(conversation?.id ?? null);
    setOpenedConversationId(conversation?.id ?? null);
    setMessages(conversation?.messages ?? []);
    setInputValue("");
    syncConversationUrl(conversation?.id ?? null);
  };

  const startNewConversation = () => {
    if (!isBusy) {
      openConversation(null);
    }
  };

  // `onOpened` zavře historii, u už otevřené konverzace hned a bez načítání.
  const selectConversation = (conversationId: string, onOpened: () => void) => {
    if (conversationId === activeConversationId) {
      onOpened();
      return;
    }

    if (isBusy) {
      return;
    }

    void load.run(() => loadAssistantConversation(walletId, conversationId), {
      errorTitle: "Konverzaci se nepodařilo načíst",
      onSuccess: (conversation) => {
        openConversation(conversation);
        onOpened();
      },
    });
  };

  // Přejmenování pořadí konverzací nemění, konverzaci proto nahradíme na místě.
  const replaceConversation = (renamed: AssistantConversationListItem) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === renamed.id ? renamed : conversation,
      ),
    );
  };

  const deleteConversation = async (
    conversationId: string,
    onDeleted: () => void,
  ) => {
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
          onDeleted();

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

    if (!trimmedContent || isBusy || !isAvailable) {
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

  return {
    conversations,
    messages,
    inputValue,
    activeConversationId,
    openedConversationId,

    // Nová konverzace název zatím nemá.
    activeConversationTitle:
      conversations.find(
        (conversation) => conversation.id === activeConversationId,
      )?.title ?? null,

    isAnswering: send.isPending,
    isLoadingConversation: load.isPending,
    isBusy,

    setInputValue,
    sendMessage,
    startNewConversation,
    selectConversation,
    replaceConversation,
    deleteConversation,
  };
}
