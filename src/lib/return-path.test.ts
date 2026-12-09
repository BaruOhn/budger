import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseReturnPath } from "./return-path";

describe("parseReturnPath", () => {
  it("propustí stránku pozvánky s klíčem i bez něj", () => {
    assert.equal(
      parseReturnPath("/pozvanka/cmx1abc?k=Ab_-9"),
      "/pozvanka/cmx1abc?k=Ab_-9",
    );
    assert.equal(parseReturnPath("/pozvanka/cmx1abc"), "/pozvanka/cmx1abc");
  });

  it("zahodí cizí weby a jiné stránky (open redirect)", () => {
    for (const value of [
      "https://evil.example/pozvanka/x",
      "//evil.example/pozvanka/x",
      "/\\evil.example",
      "/pozvanka/x?k=a&next=//evil.example",
      "/pozvanka/../profil",
      "/profil",
      "",
      undefined,
      ["/pozvanka/x"],
    ]) {
      assert.equal(parseReturnPath(value), null, String(value));
    }
  });
});
