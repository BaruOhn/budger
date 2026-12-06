import type {
  AssistantChatMessage,
  AssistantConversationListItem,
} from "./types";

export function createConversationTitle(message: string) {
  const trimmed = message.trim().replace(/\s+/g, " ");

  if (!trimmed) return "Nová konverzace";
  if (trimmed.length <= 48) return trimmed;

  return `${trimmed.slice(0, 48)}…`;
}

/**
 * Text zprávy bez značek Markdownu (**tučně**, odrážky, nadpisy, odkazy)
 * – náhled v historii je obyčejný text, značky by v něm byly vidět.
 */
export function stripMarkdown(content: string): string {
  return (
    content
      // Nadpisy, citace a odrážky na začátku řádku.
      .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+[.)]\s+)/gm, "")
      // Odkaz [text](adresa) → text.
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      // Tučné a kurzíva (** __ * _) a kód (`).
      .replace(/(\*\*|__)(.+?)\1/g, "$2")
      .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, "$1$2")
      .replace(/`([^`]+)`/g, "$1")
  );
}

export function createMessagePreview(content: string) {
  const trimmed = stripMarkdown(content).trim().replace(/\s+/g, " ");

  if (!trimmed) return "";
  if (trimmed.length <= 80) return trimmed;

  return `${trimmed.slice(0, 80)}…`;
}

/**
 * Převede zprávu z databáze na tvar pro klienta.
 */
export function mapAssistantMessage(message: {
  id: string;
  role: string;
  content: string;
  createdAt: Date;
}): AssistantChatMessage {
  return {
    id: message.id,
    role: message.role === "assistant" ? "assistant" : "user",
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };
}

/**
 * Převede konverzaci z databáze na položku historie.
 * `messages` má obsahovat nejvýše poslední zprávu (náhled).
 */
export function mapConversationListItem(conversation: {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messages?: { content: string }[];
}): AssistantConversationListItem {
  const lastMessage = conversation.messages?.[0];

  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
    lastMessagePreview: lastMessage
      ? createMessagePreview(lastMessage.content)
      : undefined,
  };
}

/**
 * Výběr poslední zprávy konverzace pro náhled v historii.
 */
export const LAST_MESSAGE_PREVIEW_INCLUDE = {
  messages: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
    select: { content: true },
  },
};
