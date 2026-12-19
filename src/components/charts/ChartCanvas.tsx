"use client";

import { useEffect, useRef } from "react";

import {
  Chart as ChartJS,
  type ChartConfiguration,
  type ChartType,
} from "chart.js";

import { cn } from "@/lib/utils";

import { registerChartJs } from "@/lib/charts/registerChartJs";

import {
  readChartThemeColors,
  type ChartThemeColors,
} from "@/styles/chart-theme";

/*
 * Písmo aplikace (Nunito) pro všechny grafy. Chart.js kreslí na canvas
 * a CSS písmo nedědí – bez tohoto by popisky os a bubliny měly jeho
 * výchozí Helveticu/Arial. Rodina se čte z vypočteného stylu, protože
 * next/font jí dává vygenerované jméno (včetně záložního písma).
 * Velikost a tloušťka odpovídají stylu `caption` z `typography.ts`.
 */
function applyAppFont(canvas: HTMLCanvasElement) {
  ChartJS.defaults.font.family = getComputedStyle(canvas).fontFamily;
  ChartJS.defaults.font.size = 12;
  ChartJS.defaults.font.weight = 600;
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

  // Poslední sestavení konfigurace, aby ho mohl použít i observer motivu.
  const buildConfigRef = useRef<(() => ChartConfiguration<TType>) | null>(null);

  /*
   * Změna dat nebo barev: existující graf se jen aktualizuje
   * (chart.update), takže výseče plynule změní barvu. Dřív se graf
   * při každé změně zničil a vytvořil znovu, přehrála se úvodní
   * animace a kliknutí během ní trefilo jinou výseč.
   */
  useEffect(() => {
    registerChartJs();

    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    applyAppFont(canvas);

    const buildConfig = () => createConfig(readChartThemeColors(canvas));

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
    </div>
  );
}
