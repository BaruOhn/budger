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

import ChartTooltip, { type ChartTooltipData } from "./ChartTooltip";

import { cn } from "@/lib/utils";

import { registerDoughnutChart } from "@/lib/charts/register-doughnut-chart";

import {
  readChartThemeColors,
  readRadius,
  type ChartThemeColors,
} from "@/styles/chart-theme";

/*
 * Společný vzhled všech grafů. Chart.js kreslí na canvas a CSS nedědí –
 * bez tohoto by měl vlastní písmo (Helvetica) a odstíny mimo paletu.
 *
 * Písmo: rodina se čte z vypočteného stylu, protože next/font jí dává
 * vygenerované jméno (včetně záložního písma); velikost a tloušťka
 * odpovídají stylu `caption` z `typography.ts`. Sloupce mají drobné zaoblení.
 */
function applyChartDefaults(canvas: HTMLCanvasElement) {
  const { defaults } = ChartJS;

  defaults.font.family = getComputedStyle(canvas).fontFamily;
  defaults.font.size = 12;
  defaults.font.weight = 600;

  /*
   * Knihovna při najetí barvu sama zesytí na odstín mimo paletu. Barva
   * proto zůstává, najetí ukazuje bublina s hodnotou.
   */
  defaults.hoverBackgroundColor = (_context, options) =>
    options.backgroundColor as Color;

  // Sloupce jsou zaregistrované jen na stránkách, které je používají.
  if (defaults.elements.bar) {
    defaults.elements.bar.borderRadius = readRadius(canvas, "small");
  }
}

/*
 * Bublinu s hodnotou kreslí místo knihovny `ChartTooltip`. Knihovna dál
 * rozhoduje, kdy a s jakým textem se ukáže (`callbacks` v konfiguraci
 * grafu); tady se její údaje jen předají ven.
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
          // Souřadnice hned konečné, ne rozpracované animací.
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
   * má obalit `useCallback`: nová funkce znamená aktualizaci grafu.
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

  // Poslední sestavení konfigurace, aby ho mohl použít i observer motivu.
  const buildConfigRef = useRef<(() => ChartConfiguration<TType>) | null>(null);

  /*
   * Změna dat nebo barev: existující graf se jen aktualizuje
   * (chart.update), takže výseče plynule změní barvu. Dřív se graf
   * při každé změně zničil a vytvořil znovu, přehrála se úvodní
   * animace a kliknutí během ní trefilo jinou výseč.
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
      /*
       * Datové sady se upravují na místě. Nový objekt sady by Chart.js
       * považoval za novou sadu a výseče by znovu roztočil od nuly.
       */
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

  /*
   * Téma je class-based (<html class="dark">). Při jeho změně se
   * znovu načtou CSS proměnné a graf se vytvoří znovu.
   */
  useEffect(() => {
    const canvas = canvasRef.current;

    const themeObserver = new MutationObserver(() => {
      const buildConfig = buildConfigRef.current;

      if (!canvas || !buildConfig) {
        return;
      }

      // Nový graf o otevřené bublině neví, sama by nezmizela.
      setTooltip(null);

      chartRef.current?.destroy();

      chartRef.current = new ChartJS<TType>(canvas, buildConfig());
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    /*
     * Když se graf vykreslí dřív, než se Nunito stáhne, canvas použije
     * záložní písmo a sám se nepřekreslí. Po načtení písem se proto
     * graf jednou překreslí (bez animace).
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
