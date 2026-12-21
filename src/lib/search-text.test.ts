import assert from "node:assert/strict";
import test from "node:test";

import { matchesSearchText } from "./search-text";

test("najde text s rozloženou diakritikou (export z banky)", () => {
  // „Spořící“ zapsané jako písmena a samostatné háčky a čárky (NFD).
  const bankText = "Převod na Spořící účet".normalize("NFD");

  assert.equal(matchesSearchText(bankText, "Spořící"), true);
  assert.equal(matchesSearchText(bankText, "sporici"), true);
  assert.equal(matchesSearchText(bankText, "SPOŘÍCÍ účet"), true);
  assert.equal(matchesSearchText(bankText, "běžný"), false);
});

test("víc slov musí sedět všechna, v libovolném pořadí", () => {
  assert.equal(
    matchesSearchText("Jídlo a restaurace", "restaurace jidlo"),
    true,
  );
  assert.equal(matchesSearchText("Jídlo a restaurace", "jidlo kino"), false);
});

test("prázdný dotaz odpovídá všemu", () => {
  assert.equal(matchesSearchText("cokoli", "   "), true);
});
