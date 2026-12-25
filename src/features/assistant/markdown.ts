/*
 * Model píše jednoduchý Markdown: odstavce, odrážky, číslované seznamy
 * a tučné písmo.
 */

export type MarkdownBlock =
  | { type: "paragraph"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

export interface TextSegment {
  text: string;
  bold: boolean;
}

/**
 * Rozdělí odpověď modelu na odstavce a seznamy. Prázdný řádek ukončí
 * odstavec i seznam, sousední řádky odstavce spojí mezerou.
 */
export function parseMarkdownBlocks(content: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let paragraphLines: string[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", text: paragraphLines.join(" ") });
      paragraphLines = [];
    }
  };
  const flushList = () => {
    if (listType && listItems.length > 0) {
      blocks.push({ type: listType, items: listItems });
    }

    listItems = [];
    listType = null;
  };
  const addListItem = (type: "ul" | "ol", item: string) => {
    flushParagraph();

    if (listType !== type) {
      flushList();
    }

    listType = type;
    listItems.push(item);
  };

  for (const line of content.split("\n")) {
    const trimmedLine = line.trim();
    const unorderedItem = trimmedLine.match(/^[-*]\s+(.+)$/)?.[1];
    const orderedItem = trimmedLine.match(/^\d+[.)]\s+(.+)$/)?.[1];

    if (!trimmedLine) {
      flushParagraph();
      flushList();
    } else if (unorderedItem) {
      addListItem("ul", unorderedItem);
    } else if (orderedItem) {
      addListItem("ol", orderedItem);
    } else {
      flushList();
      paragraphLines.push(trimmedLine);
    }
  }

  flushParagraph();
  flushList();

  return blocks;
}

/** Rozdělí text na úseky podle tučného písma `**…**`. */
export function splitBoldText(text: string): TextSegment[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4
        ? { text: part.slice(2, -2), bold: true }
        : { text: part, bold: false },
    );
}
