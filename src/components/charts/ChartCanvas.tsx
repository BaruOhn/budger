"use client";

import { useEffect, useRef, useState } from "react";
import {
  Chart as ChartJS,
  type ChartConfiguration,
  type ChartOptions,
  type ChartType,
  type Color,
  type TooltipModel,
} from "chart.js";

import { registerDoughnutChart } from "@/lib/charts/register-doughnut-chart";
import { cn } from "@/lib/utils";
import {
  readChartThemeColors,
  readRadius,
  type ChartThemeColors,
} from "@/styles/chart-theme";

import ChartTooltip, { type ChartTooltipData } from "./ChartTooltip";

/*
 * Chart.js kreslí na canvas a CSS třídy ani proměnné nezná.
 * Motiv aplikace proto čteme z vypočteného stylu stránky.
 */
function applyChartDefaults(canvas: HTMLCanvasElement) {
  const { defaults } = ChartJS;

  defaults.font.family = getComputedStyle(canvas).fontFamily;
  defaults.font.size = 12;
  defaults.font.weight = 600;

  /*
   * Knihovna by při najetí barvu zesytila na odstín mimo paletu.
   * Najetí proto ukazuje jen bublina s hodnotou.
   */
  defaults.hoverBackgroundColor = (_context, options) =>
    options.backgroundColor as Color;

  // Sloupce jsou zaregistrované jen na stránkách, které je mají.
  if (defaults.elements.bar) {
    defaults.elements.bar.borderRadius = readRadius(canvas, "small");
  }
}

/*
 * Bublinu s hodnotou kreslíme vlastní komponentou (`ChartTooltip`), aby
 * měla vzhled aplikace a plátno ji neořízlo.
 */
function withHtmlTooltip<TType extends ChartType>(
  config: ChartConfiguration<TType>,
  onChange: (data: ChartTooltipData | null) => void,
): ChartConfiguration<TType> {
  const options = (config.options ?? {}) as ChartOptions;

  const external = ({ tooltip }: { tooltip: TooltipModel<ChartType> }) => {
    if (tooltip.opacity === 0) {
      onChange(null);

      return;
    }

    onChange({
      x: tooltip.caretX,
      y: tooltip.caretY,
      title: tooltip.title.filter(Boolean),
      lines: tooltip.body.flatMap((item, index) =>
        item.lines.map((text) => ({
          text,
          color: String(tooltip.labelColors[index].backgroundColor),
        })),
      ),
      footer: tooltip.footer.filter(Boolean),
    });
  };

  return {
    ...config,
    options: {
      ...options,
      plugins: {
        ...options.plugins,
        tooltip: {
          ...options.plugins?.tooltip,
          enabled: false,
          // Bez animace, jinak bychom dostali souřadnice uprostřed pohybu.
          animation: false,
          external,
        },
      },
    },
  } as ChartConfiguration<TType>;
}

type ChartConfigFactory<TType extends ChartType> = (
  theme: ChartThemeColors,
) => ChartConfiguration<TType>;

interface ChartCanvasProps<TType extends ChartType> {
  ariaLabel: string;
  className?: string;

  /**
   * Sestaví konfiguraci grafu z aktuálních barev motivu. Volající ji
   * obalí `useCallback`, protože nová funkce znamená aktualizaci grafu.
   */
  createConfig: ChartConfigFactory<TType>;
}

export default function ChartCanvas<TType extends ChartType>({
  ariaLabel,
  className,
  createConfig,
}: ChartCanvasProps<TType>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<ChartJS<TType> | null>(null);
  const [tooltip, setTooltip] = useState<ChartTooltipData | null>(null);

  // Observer motivu potřebuje poslední sestavení konfigurace.
  const buildConfigRef = useRef<(() => ChartConfiguration<TType>) | null>(null);

  /*
   * Při změně dat existující graf jen aktualizujeme. Nový graf by
   * přehrál úvodní animaci a kliknutí během ní by trefilo jinou výseč.
   */
  useEffect(() => {
    registerDoughnutChart();
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const buildConfig = () => {
      const theme = readChartThemeColors(canvas);
      applyChartDefaults(canvas);

      return withHtmlTooltip(createConfig(theme), setTooltip);
    };

    buildConfigRef.current = buildConfig;
    const nextConfig = buildConfig();
    const chart = chartRef.current;

    if (chart && (chart.config as { type?: string }).type === nextConfig.type) {
      // Sady upravujeme na místě; nový objekt by Chart.js roztočil od nuly.
      chart.data.labels = nextConfig.data.labels;

      nextConfig.data.datasets.forEach((dataset, index) => {
        const existing = chart.data.datasets[index];

        if (existing) {
          Object.assign(existing, dataset);
        } else {
          chart.data.datasets.push(dataset);
        }
      });

      chart.data.datasets.length = nextConfig.data.datasets.length;

      if (nextConfig.options) {
        chart.options = nextConfig.options;
      }

      chart.update();

      return;
    }

    chart?.destroy();
    chartRef.current = new ChartJS<TType>(canvas, nextConfig);
  }, [createConfig]);

  // Motiv mění třídu na <html>; graf pak vytvoříme znovu s novými barvami.
  useEffect(() => {
    const canvas = canvasRef.current;

    const themeObserver = new MutationObserver(() => {
      const buildConfig = buildConfigRef.current;

      if (!canvas || !buildConfig) {
        return;
      }

      // Nový graf o otevřené bublině neví a sama by nezmizela.
      setTooltip(null);
      chartRef.current?.destroy();
      chartRef.current = new ChartJS<TType>(canvas, buildConfig());
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    /*
     * Graf vykreslený před stažením písma by zůstal se záložním písmem,
     * proto ho po načtení písem jednou překreslíme.
     */
    let isMounted = true;

    void document.fonts?.ready.then(() => {
      if (isMounted) {
        chartRef.current?.update("none");
      }
    });

    return () => {
      isMounted = false;
      themeObserver.disconnect();
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, []);

  return (
    <div className={cn("relative min-h-0 min-w-0", className)}>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />

      {tooltip && <ChartTooltip data={tooltip} />}
    </div>
  );
}
