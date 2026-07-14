"use client";

import React from "react";

import { AssistantChatMessage } from "../types";

type MarkdownBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "ul";
      items: string[];
    }
  | {
      type: "ol";
      items: string[];
    };

function renderInlineMarkdown(
  text: string,
) {
  const parts = text.split(
    /(\*\*[^*]+\*\*)/g,
  );

  return parts.map((part, index) => {
    if (
      part.startsWith("**") &&
      part.endsWith("**")
    ) {
      return (
        <strong
          key={index}
          className="font-black text-foreground"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }

    return (
      <React.Fragment key={index}>
        {part}
      </React.Fragment>
    );
  });
}

function parseSimpleMarkdown(
  content: string,
): MarkdownBlock[] {
  const lines = content.split("\n");
  const blocks: MarkdownBlock[] = [];

  let paragraphLines: string[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushParagraph = () => {
    if (paragraphLines.length === 0) {
      return;
    }

    blocks.push({
      type: "paragraph",
      text: paragraphLines.join(" "),
    });

    paragraphLines = [];
  };

  const flushList = () => {
    if (
      !listType ||
      listItems.length === 0
    ) {
      return;
    }

    blocks.push({
      type: listType,
      items: listItems,
    });

    listItems = [];
    listType = null;
  };

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (!trimmedLine) {
      flushParagraph();
      flushList();

      continue;
    }

    const unorderedMatch =
      trimmedLine.match(/^[-*]\s+(.+)$/);

    const orderedMatch =
      trimmedLine.match(
        /^\d+[.)]\s+(.+)$/,
      );

    if (unorderedMatch) {
      flushParagraph();

      if (
        listType &&
        listType !== "ul"
      ) {
        flushList();
      }

      listType = "ul";
      listItems.push(unorderedMatch[1]);

      continue;
    }

    if (orderedMatch) {
      flushParagraph();

      if (
        listType &&
        listType !== "ol"
      ) {
        flushList();
      }

      listType = "ol";
      listItems.push(orderedMatch[1]);

      continue;
    }

    flushList();
    paragraphLines.push(trimmedLine);
  }

  flushParagraph();
  flushList();

  return blocks;
}

export default function AssistantMessageBubble({
  message,
}: {
  message: AssistantChatMessage;
}) {
  const isUser =
    message.role === "user";

  if (isUser) {
    return (
      <div
        className={`
          ml-auto max-w-[85%]
          rounded-3xl rounded-br-sm
          bg-primary
          px-5 py-4
          text-sm font-medium leading-relaxed
          text-primary-foreground
        `}
      >
        <p className="whitespace-pre-wrap">
          {message.content}
        </p>
      </div>
    );
  }

  const blocks =
    parseSimpleMarkdown(message.content);

  return (
    <div
      className={`
        mr-auto max-w-[85%]
        rounded-3xl rounded-bl-sm
        border border-border
        bg-surface
        px-5 py-4
        text-sm font-medium leading-relaxed
        text-foreground
        md:px-6 md:py-5
      `}
    >
      <div className="space-y-4">
        {blocks.map((block, index) => {
          if (
            block.type === "paragraph"
          ) {
            return (
              <p
                key={index}
                className="leading-7"
              >
                {renderInlineMarkdown(
                  block.text,
                )}
              </p>
            );
          }

          if (block.type === "ul") {
            return (
              <ul
                key={index}
                className="list-disc space-y-2 pl-5 marker:text-accent"
              >
                {block.items.map(
                  (item, itemIndex) => (
                    <li
                      key={itemIndex}
                      className="leading-7"
                    >
                      {renderInlineMarkdown(
                        item,
                      )}
                    </li>
                  ),
                )}
              </ul>
            );
          }

          return (
            <ol
              key={index}
              className="list-decimal space-y-2 pl-5 marker:font-black marker:text-accent"
            >
              {block.items.map(
                (item, itemIndex) => (
                  <li
                    key={itemIndex}
                    className="leading-7"
                  >
                    {renderInlineMarkdown(
                      item,
                    )}
                  </li>
                ),
              )}
            </ol>
          );
        })}
      </div>
    </div>
  );
}