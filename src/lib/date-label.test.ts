import assert from "node:assert/strict";

import test from "node:test";

import { formatDateOnlyLabel, formatDateOnlyShort } from "./date-label";

// Intl odděluje části data nedělitelnou mezerou; pro čitelnost ji nahradíme.
function label(value: string, today = "2026-12-05") {
  return formatDateOnlyLabel(value, today).replace(/\s/g, " ");
}

test("dnešek, včerejšek a zítřek mají slovo před datem", () => {
  assert.equal(label("2026-12-05"), "Dnes, 5. prosince 2026");
  assert.equal(label("2026-12-04"), "Včera, 4. prosince 2026");
  assert.equal(label("2026-12-06"), "Zítra, 6. prosince 2026");
});

test("jiný den jen datem", () => {
  assert.equal(label("2026-11-28"), "28. listopadu 2026");
});

test("přes hranici měsíce i roku", () => {
  assert.equal(label("2026-12-31", "2027-01-01"), "Včera, 31. prosince 2026");
});

test("neplatná hodnota vybídne k výběru", () => {
  assert.equal(label(""), "Vyber datum");
});

test("krátké datum v řádku importu", () => {
  assert.equal(
    formatDateOnlyShort("2026-12-05").replace(/\s/g, " "),
    "5. 12. 2026",
  );
  assert.equal(formatDateOnlyShort(""), "Vyber datum");
});
