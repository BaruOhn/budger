-- Index na `conversationId` plně pokryje index na (`conversationId`, `createdAt`).
DROP INDEX "AssistantMessage_conversationId_idx";
