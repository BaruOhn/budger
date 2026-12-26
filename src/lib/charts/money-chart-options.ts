import type {
  ChartOptions,
  ChartType,
  TooltipItem,
  TooltipOptions,
} from "chart.js";

import { formatAxisCurrency, formatCurrency } from "@/lib/formatters";
import type { ChartThemeColors } from "@/styles/chart-theme";

// Bublina, ve které stačí uvést jen měněná nastavení a funkce.
type TooltipOverrides<TType extends ChartType> = Omit<
  Partial<TooltipOptions<TType>>,
  "callbacks"
> & { callbacks?: Partial<TooltipOptions<TType>["callbacks"]> };

interface MoneyChartSettings<TType extends ChartType> {
  // Nadpis bubliny podle pořadí sloupce, např. celý název měsíce.
  tooltipTitle?: (index: number) => string;

  // Odlišnosti bubliny konkrétního grafu (filtr, řazení, vlastní řádky).
  tooltip?: TooltipOverrides<TType>;

  stacked?: boolean;
  yAxis?: { beginAtZero?: boolean; suggestedMax?: number };

  // Bez `onSelect` graf na klik nereaguje a kurzor se nemění.
  onSelect?: (element: { index: number; datasetIndex: number }) => void;
  canSelect?: (index: number) => boolean;
}

/**
 * Vrátí řádek bubliny „Série: částka“, např. „Výdaje: 1 250 Kč“.
 */
export function moneyTooltipLabel(item: TooltipItem<ChartType>): string {
  return `${item.dataset.label}: ${formatCurrency(Number(item.raw))}`;
}

/**
 * Sestaví společné nastavení grafů s částkami: bublina pro celý sloupec,
 * osa bez haléřů, bez legendy a animace a volitelně klik na sloupec.
 */
export function moneyChartOptions<TType extends ChartType>(
  theme: ChartThemeColors,
  {
    tooltipTitle,
    tooltip,
    stacked = false,
    yAxis,
    onSelect,
    canSelect = () => true,
  }: MoneyChartSettings<TType> = {},
): ChartOptions<TType> {
  const selectable = (index: number | undefined): index is number =>
    onSelect !== undefined && index !== undefined && canSelect(index);

  const options: ChartOptions<ChartType> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...(tooltip as Partial<TooltipOptions<ChartType>>),
        callbacks: {
          ...(tooltipTitle && {
            title: (items) => tooltipTitle(items[0].dataIndex),
          }),
          label: moneyTooltipLabel,
          ...tooltip?.callbacks,
        } as TooltipOptions<ChartType>["callbacks"],
      },
    },
    scales: {
      x: {
        stacked,
        grid: { display: false },
        ticks: { color: theme.foregroundMuted },
      },
      y: {
        stacked,
        ...yAxis,
        grid: { color: theme.border },
        border: { display: false },
        ticks: {
          color: theme.foregroundMuted,
          maxTicksLimit: 5,
          // Haléře na ose neukazujeme, značky jsou zaokrouhlené.
          callback: (value) => formatAxisCurrency(Number(value)),
        },
      },
    },
    onClick: (event, elements, chart) => {
      /*
       * Bublina patří celému sloupci (`mode: "index"`), Chart.js proto
       * vrátí sloupce všech sérií. Vybereme ten, na který uživatel opravdu
       * klikl; mimo sloupec poslední sérii (v Historii vybraný rok).
       */
      const [hit] = event.native
        ? chart.getElementsAtEventForMode(
            event.native,
            "nearest",
            { intersect: true },
            false,
          )
        : [];
      const element = hit ?? elements.at(-1);

      if (element && selectable(element.index)) {
        onSelect?.({
          index: element.index,
          datasetIndex: element.datasetIndex,
        });
      }
    },
    onHover: (event, elements) => {
      const target = event.native?.target as HTMLElement | undefined;

      if (target) {
        target.style.cursor = selectable(elements[0]?.index)
          ? "pointer"
          : "default";
      }
    },
  };

  return options as ChartOptions<TType>;
}
