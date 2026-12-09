import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ActionError } from "./action-result";
import {
  AVATAR_TEXT_EXTRA_COLORS,
  avatarDisplayColor,
  parseAvatarColors,
  toAvatarColors,
} from "./avatarColors";
import { displayColor } from "./displayColor";
import { DEFAULT_COLORS } from "./defaultColors";

const [VIOLET, LAVENDER] = DEFAULT_COLORS;

describe("toAvatarColors", () => {
  it("dvojice z palety se vrátí v zápisu palety", () => {
    assert.deepEqual(toAvatarColors(VIOLET.toLowerCase(), ` ${LAVENDER} `), {
      background: VIOLET,
      text: LAVENDER,
    });
  });

  it("chybějící, poloviční nebo cizí barva = výchozí avatar", () => {
    assert.equal(toAvatarColors(null, null), null);
    assert.equal(toAvatarColors(VIOLET, null), null);
    assert.equal(toAvatarColors(VIOLET, "#123456"), null);
  });

  it("stejná barva pozadí i textu je povolená (kontrast se neomezuje)", () => {
    assert.deepEqual(toAvatarColors(VIOLET, VIOLET), {
      background: VIOLET,
      text: VIOLET,
    });
  });
});

describe("tmavá a světlá barva písma", () => {
  const [DARK, LIGHT] = AVATAR_TEXT_EXTRA_COLORS.map((color) => color.value);

  it("jsou povolené jen pro písmo, ne pro pozadí", () => {
    assert.deepEqual(toAvatarColors(VIOLET, LIGHT.toLowerCase()), {
      background: VIOLET,
      text: LIGHT,
    });
    assert.equal(toAvatarColors(DARK, VIOLET), null);
    assert.throws(
      () => parseAvatarColors({ background: LIGHT, text: VIOLET }),
      ActionError,
    );
  });

  it("zobrazí se přesně, barvy palety přes displayColor", () => {
    assert.equal(avatarDisplayColor(LIGHT), LIGHT);
    assert.equal(avatarDisplayColor(DARK), DARK);
    assert.equal(avatarDisplayColor(VIOLET), displayColor(VIOLET));
  });
});

describe("parseAvatarColors", () => {
  it("null vrací výchozí avatar", () => {
    assert.equal(parseAvatarColors(null), null);
  });

  it("platná dvojice projde", () => {
    assert.deepEqual(
      parseAvatarColors({ background: VIOLET, text: LAVENDER }),
      { background: VIOLET, text: LAVENDER },
    );
  });

  it("barva mimo paletu nebo chybějící hodnota je chyba", () => {
    for (const value of [
      { background: VIOLET, text: "#000000" },
      { background: VIOLET },
      "violet",
      undefined,
    ]) {
      assert.throws(() => parseAvatarColors(value), ActionError);
    }
  });
});
