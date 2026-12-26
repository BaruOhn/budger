import assert from "node:assert/strict";
import { test } from "node:test";

import type { ChartThemeColors } from "@/styles/chart-theme";

import { moneyChartOptions } from "./money-chart-options";

const theme = {
  foregroundMuted: "#999999",
  border: "#333333",
} as ChartThemeColors;

// Chart.js volá obsluhu s událostí, sloupci pod kurzorem a samotným grafem.
type Handler = (event: unknown, elements: unknown[], chart?: unknown) => void;

// Graf, ve kterém kurzor zasáhl zadané sloupce (nebo žádný).
const chartHitting = (hits: unknown[]) => ({
  getElementsAtEventForMode: () => hits,
});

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

  onClick({}, [{ index: 0, datasetIndex: 0 }], chartHitting([]));
  onClick({}, [{ index: 2, datasetIndex: 1 }], chartHitting([]));
  onClick({}, [], chartHitting([]));

  assert.deepEqual(selected, [2]);
});

test("klik vybere zasažený sloupec, mimo sloupec poslední sérii", () => {
  const selected: { index: number; datasetIndex: number }[] = [];
  const onClick = moneyChartOptions<"bar">(theme, {
    onSelect: (element) => selected.push(element),
  }).onClick as unknown as Handler;
  const column = [
    { index: 10, datasetIndex: 0 },
    { index: 10, datasetIndex: 1 },
  ];
  const event = { native: {} };

  onClick(event, column, chartHitting([{ index: 10, datasetIndex: 1 }]));
  onClick(event, column, chartHitting([{ index: 10, datasetIndex: 0 }]));
  onClick(event, column, chartHitting([]));

  assert.deepEqual(
    selected.map(({ datasetIndex }) => datasetIndex),
    [1, 0, 1],
  );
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
