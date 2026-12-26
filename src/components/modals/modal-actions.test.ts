import assert from "node:assert/strict";
import { test } from "node:test";

import { Archive } from "lucide-react";

import { modalItemActions } from "./modal-actions";

const noop = () => {};

test("Smazat je vždy poslední a má nebezpečný tón", () => {
  const actions = modalItemActions({
    actions: [{ label: "Archivovat", icon: Archive, onClick: noop }],
    onDelete: noop,
  });

  assert.deepEqual(
    actions.map(({ label, tone }) => [label, tone]),
    [
      ["Archivovat", undefined],
      ["Smazat", "danger"],
    ],
  );
});

test("bez onDelete akce Smazat chybí a vypnutí platí pro všechny", () => {
  const actions = modalItemActions({
    actions: [{ label: "Archivovat", icon: Archive, onClick: noop }],
    disabled: true,
  });

  assert.equal(actions.length, 1);
  assert.equal(actions[0].disabled, true);
});
