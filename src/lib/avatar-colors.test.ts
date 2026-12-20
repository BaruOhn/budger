import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ActionError } from "./action-result";
import {
  AVATAR_COMBINATION_GROUPS,
  AVATAR_MIN_CONTRAST,
  parseAvatarColors,
  toAvatarColors,
} from "./avatar-colors";
import { DEFAULT_COLORS } from "./default-colors";
import { contrastRatio } from "./display-color";

const [VIOLET, LAVENDER] = DEFAULT_COLORS;

const combinations = AVATAR_COMBINATION_GROUPS.flatMap(
  (group) => group.combinations,
);

describe("nabídka kombinací", () => {
  it("každá barva palety je světlá, sytá i tmavá a nic se neopakuje", () => {
    assert.equal(combinations.length, DEFAULT_COLORS.length * 3);
    assert.equal(
      new Set(combinations.map((item) => item.background)).size,
      combinations.length,
    );
    assert.equal(
      new Set(combinations.map((item) => item.name)).size,
      combinations.length,
    );
  });

  it("písmo je na pozadí čitelné", () => {
    for (const { name, background, text } of combinations) {
      const ratio = contrastRatio(text, background);

      assert.ok(
        ratio >= AVATAR_MIN_CONTRAST,
        `${name}: ${ratio.toFixed(2)} : 1`,
      );
    }
  });
});

describe("toAvatarColors", () => {
  it("dvojice se vrátí v jednotném zápisu", () => {
    assert.deepEqual(toAvatarColors(VIOLET.toLowerCase(), ` ${LAVENDER} `), {
      background: VIOLET.toUpperCase(),
      text: LAVENDER.toUpperCase(),
    });
  });

  it("dřív uložená dvojice mimo dnešní nabídku platí dál", () => {
    assert.deepEqual(toAvatarColors("#123456", VIOLET), {
      background: "#123456",
      text: VIOLET.toUpperCase(),
    });
  });

  it("chybějící, poloviční nebo neplatná barva = výchozí avatar", () => {
    assert.equal(toAvatarColors(null, null), null);
    assert.equal(toAvatarColors(VIOLET, null), null);
    assert.equal(toAvatarColors(VIOLET, "red; color: blue"), null);
  });
});

describe("parseAvatarColors", () => {
  it("null vrací výchozí avatar", () => {
    assert.equal(parseAvatarColors(null), null);
  });

  it("kombinace z nabídky projde", () => {
    const { background, text } = combinations[20];

    assert.deepEqual(parseAvatarColors({ background, text }), {
      background,
      text,
    });
  });

  it("dvojice mimo nabídku nebo chybějící hodnota je chyba", () => {
    for (const value of [
      { background: combinations[0].background, text: "#000000" },
      { background: combinations[0].background, text: combinations[1].text },
      { background: VIOLET },
      "violet",
      undefined,
    ]) {
      assert.throws(() => parseAvatarColors(value), ActionError);
    }
  });
});
