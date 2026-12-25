import type {
  AssistantChatMessage,
  AssistantConversationListItem,
} from "./types";

// Název nové konverzace z první otázky, delší otázku zkrátíme.
const AUTO_TITLE_LENGTH = 48;

// Délka náhledu poslední zprávy v historii.
const PREVIEW_LENGTH = 80;

// Výběr poslední zprávy konverzace pro náhled v historii.
export const LAST_MESSAGE_PREVIEW_INCLUDE = {
  messages: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
    select: { content: true },
  },
};

// Zkrátí text na `length` znaků a delší doplní třemi tečkami.
function truncate(text: string, length: number): string {
  return text.length <= length ? text : `${text.slice(0, length)}…`;
}

/** Vrátí název nové konverzace podle první otázky. */
export function createConversationTitle(message: string): string {
  const normalized = message.trim().replace(/\s+/g, " ");

  return normalized
    ? truncate(normalized, AUTO_TITLE_LENGTH)
    : "Nová konverzace";
}

/**
 * Odstraní z textu značky Markdownu (tučné písmo, odrážky, nadpisy,
 * odkazy). Náhled v historii je obyčejný text, značky by v něm byly vidět.
 */
export function stripMarkdown(content: string): string {
  return (
    content
      // Nadpisy, citace a odrážky na začátku řádku.
      .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+[.)]\s+)/gm, "")
      // Odkaz [text](adresa) nahradíme samotným textem.
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      // Tučné písmo, kurzíva a kód; hvězdičku uvnitř slova necháme.
      .replace(/(\*\*|__)(.+?)\1/g, "$2")
      .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, "$1$2")
      .replace(/`([^`]+)`/g, "$1")
  );
}

/** Vrátí krátký náhled zprávy pro historii jako obyčejný text. */
export function createMessagePreview(content: string): string {
  return truncate(
    stripMarkdown(content).trim().replace(/\s+/g, " "),
    PREVIEW_LENGTH,
  );
}

/** Převede zprávu z databáze na tvar pro prohlížeč. */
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
 *
 * @param conversation `messages` obsahuje nejvýš poslední zprávu pro náhled.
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
