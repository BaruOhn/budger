"use client";

import { Edit2, MessageSquare, Plus, Trash2 } from "lucide-react";
import { AssistantConversationListItem } from "../types";
import { cn } from "@/lib/utils";

export default function AssistantConversationSidebar({
    conversations,
    activeConversationId,
    isLoading,
    onNewConversation,
    onSelectConversation,
    onRenameConversation,
    onDeleteConversation,
}: {
    conversations: AssistantConversationListItem[];
    activeConversationId: string | null;
    isLoading: boolean;
    onNewConversation: () => void;
    onSelectConversation: (conversationId: string) => void;
    onRenameConversation: (conversation: AssistantConversationListItem) => void;
    onDeleteConversation: (conversationId: string) => void;
}) {
    return (
        <aside className="flex min-h-0 flex-col rounded-4xl border border-border/40 bg-surface/70 p-3 shadow-sm backdrop-blur-md">
            <div className="mb-3 px-2 pt-1">
                <p className="text-xs font-black uppercase tracking-widest text-foreground-muted">
                    Budger
                </p>
                <h2 className="text-lg font-black text-foreground">Konverzace</h2>
            </div>

            <button
                type="button"
                onClick={onNewConversation}
                className="mb-4 flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 px-4 py-3 text-left text-sm font-black text-foreground transition-all hover:border-accent/50 hover:bg-accent/5"
            >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-accent">
                    <Plus size={18} />
                </span>
                Nová konverzace
            </button>

            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {isLoading ? (
                    <p className="px-3 py-4 text-sm font-bold text-foreground-muted">
                        Načítám historii…
                    </p>
                ) : conversations.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-border/60 bg-background/40 p-5 text-center">
                        <MessageSquare
                            size={28}
                            className="mx-auto mb-3 text-foreground-muted"
                        />
                        <p className="text-sm font-black text-foreground">
                            Zatím žádné konverzace
                        </p>
                        <p className="mt-1 text-xs font-medium text-foreground-muted">
                            První konverzace vznikne po odeslání dotazu.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {conversations.map((conversation) => {
                            const isActive = conversation.id === activeConversationId;

                            return (
                                <div
                                    key={conversation.id}
                                    className={cn(
                                        "group rounded-2xl border transition-all",
                                        isActive
                                            ? "border-accent/50 bg-accent/10"
                                            : "border-transparent bg-transparent hover:border-border/50 hover:bg-background/50"
                                    )}
                                >
                                    <button
                                        type="button"
                                        onClick={() => onSelectConversation(conversation.id)}
                                        className="w-full px-4 py-3 text-left"
                                    >
                                        <div className="flex items-start gap-3">
                                            <span
                                                className={cn(
                                                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                                                    isActive
                                                        ? "bg-accent text-accent-foreground"
                                                        : "bg-background text-foreground-muted"
                                                )}
                                            >
                                                <MessageSquare size={16} />
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-black text-foreground">
                                                    {conversation.title}
                                                </p>

                                                {conversation.lastMessagePreview && (
                                                    <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-foreground-muted">
                                                        {conversation.lastMessagePreview}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </button>

                                    <div className="flex justify-end gap-1 px-3 pb-2 opacity-0 transition-opacity group-hover:opacity-100">
                                        <button
                                            type="button"
                                            onClick={() => onRenameConversation(conversation)}
                                            className="flex h-8 w-8 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-background hover:text-accent"
                                            title="Přejmenovat"
                                        >
                                            <Edit2 size={14} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onDeleteConversation(conversation.id)}
                                            className="flex h-8 w-8 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-background hover:text-error"
                                            title="Smazat"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </aside>
    );
}