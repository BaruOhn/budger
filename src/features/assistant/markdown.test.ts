import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseMarkdownBlocks, splitBoldText } from "./markdown";

describe("parseMarkdownBlocks", () => {
  it("odstavce oddělené prázdným řádkem, sousední řádky spojené", () => {
    assert.deepEqual(parseMarkdownBlocks("První\nřádek\n\nDruhý"), [
      { type: "paragraph", text: "První řádek" },
      { type: "paragraph", text: "Druhý" },
    ]);
  });

  it("odrážky a číslovaný seznam jako samostatné bloky", () => {
    assert.deepEqual(
      parseMarkdownBlocks("Úvod\n- jídlo\n* doprava\n1. první\n2) druhý"),
      [
        { type: "paragraph", text: "Úvod" },
        { type: "ul", items: ["jídlo", "doprava"] },
        { type: "ol", items: ["první", "druhý"] },
      ],
    );
  });

  it("text za seznamem začne nový odstavec", () => {
    assert.deepEqual(parseMarkdownBlocks("- bod\nZávěr"), [
      { type: "ul", items: ["bod"] },
      { type: "paragraph", text: "Závěr" },
    ]);
  });
});

describe("splitBoldText", () => {
  it("tučné úseky oddělí od běžného textu", () => {
    assert.deepEqual(splitBoldText("Za **jídlo** utrácíš nejvíc"), [
      { text: "Za ", bold: false },
      { text: "jídlo", bold: true },
      { text: " utrácíš nejvíc", bold: false },
    ]);
  });

  it("osamocené hvězdičky nechá v textu", () => {
    assert.deepEqual(splitBoldText("2 * 3 a ****"), [
      { text: "2 * 3 a ****", bold: false },
    ]);
  });
});
