"use client";

import { Fragment } from "react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { parseMarkdownBlocks, splitBoldText } from "../markdown";
import type { AssistantChatMessage } from "../types";

function InlineMarkdown({ text }: { text: string }) {
  return splitBoldText(text).map((segment, index) =>
    segment.bold ? (
      <strong key={index} className="font-black text-foreground">
        {segment.text}
      </strong>
    ) : (
      <Fragment key={index}>{segment.text}</Fragment>
    ),
  );
}

/**
 * Vykreslí zprávu konverzace jako bublinu: otázku uživatele vpravo jako
 * prostý text, odpověď asistenta vlevo s jednoduchým Markdownem.
 */
export default function AssistantMessageBubble({
  message,
}: {
  message: AssistantChatMessage;
}) {
  if (message.role === "user") {
    return (
      <div
        // Vlastní otázku uživatel zná, čtečka ohlásí jen odpověď.
        aria-live="off"
        className={cn(
          TEXT.text,
          "ml-auto max-w-[85%] rounded-surface rounded-br-small px-5 py-4",
          // Dlouhá adresa nebo slovo bez mezer se zalomí, z bubliny nepřeteče.
          "wrap-break-word",
          "bg-primary leading-relaxed text-primary-foreground",
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        TEXT.text,
        "mr-auto max-w-[85%] rounded-surface rounded-bl-small px-5 py-4 md:px-6 md:py-5",
        "wrap-break-word",
        "bg-surface leading-relaxed text-foreground",
      )}
    >
      <div className="space-y-4">
        {parseMarkdownBlocks(message.content).map((block, index) => {
          if (block.type === "paragraph") {
            return (
              <p key={index} className="leading-7">
                <InlineMarkdown text={block.text} />
              </p>
            );
          }

          const ListTag = block.type;

          return (
            <ListTag
              key={index}
              className={cn(
                "space-y-2 pl-5 marker:text-accent",
                block.type === "ul"
                  ? "list-disc"
                  : "list-decimal marker:font-black",
              )}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="leading-7">
                  <InlineMarkdown text={item} />
                </li>
              ))}
            </ListTag>
          );
        })}
      </div>
    </div>
  );
}
