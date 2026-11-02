// src/features/assistant/utils.ts

export function createConversationTitle(message: string) {
  const trimmed = message.trim().replace(/\s+/g, " ");

  if (!trimmed) return "Nová konverzace";
  if (trimmed.length <= 48) return trimmed;

  return `${trimmed.slice(0, 48)}…`;
}

export function createMessagePreview(content: string) {
  const trimmed = content.trim().replace(/\s+/g, " ");

  if (!trimmed) return "";
  if (trimmed.length <= 80) return trimmed;

  return `${trimmed.slice(0, 80)}…`;
}
