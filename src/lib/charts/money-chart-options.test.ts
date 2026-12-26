import assert from "node:assert/strict";
import { test } from "node:test";

import type { ChartThemeColors } from "@/styles/chart-theme";

import { moneyChartOptions } from "./money-chart-options";

const theme = {
  foregroundMuted: "#999999",
  border: "#333333",
} as ChartThemeColors;

// Chart.js volá obsluhu s událostí a zasaženými sloupci; stačí nám jejich index.
type Handler = (event: unknown, elements: unknown[]) => void;

test("osa částek a skládané sloupce podle nastavení", () => {
  const options = moneyChartOptions<"bar">(theme, {
    stacked: true,
    yAxis: { beginAtZero: true, suggestedMax: 1100 },
  });
  const y = options.scales?.y as Record<string, unknown>;

  assert.equal((options.scales?.x as { stacked: boolean }).stacked, true);
  assert.equal(y.stacked, true);
  assert.equal(y.beginAtZero, true);
  assert.equal(y.suggestedMax, 1100);
});

test("klik vybere jen sloupec, který jde otevřít", () => {
  const selected: number[] = [];
  const options = moneyChartOptions<"bar">(theme, {
    onSelect: ({ index }) => selected.push(index),
    canSelect: (index) => index > 0,
  });
  const onClick = options.onClick as unknown as Handler;

  onClick({}, [{ index: 0, datasetIndex: 0 }]);
  onClick({}, [{ index: 2, datasetIndex: 1 }]);
  onClick({}, []);

  assert.deepEqual(selected, [2]);
});

test("kurzor ruky jen nad sloupcem, který jde otevřít", () => {
  const target = { style: { cursor: "" } };
  const onHover = moneyChartOptions<"bar">(theme, {
    onSelect: () => {},
    canSelect: (index) => index === 1,
  }).onHover as unknown as Handler;

  onHover({ native: { target } }, [{ index: 1 }]);
  assert.equal(target.style.cursor, "pointer");

  onHover({ native: { target } }, [{ index: 0 }]);
  assert.equal(target.style.cursor, "default");
});

test("graf bez onSelect na klik nereaguje", () => {
  const target = { style: { cursor: "" } };
  const onHover = moneyChartOptions<"bar">(theme).onHover as unknown as Handler;

  onHover({ native: { target } }, [{ index: 0 }]);
  assert.equal(target.style.cursor, "default");
});
