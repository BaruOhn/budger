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

type ChartConfigFactory<TType extends ChartType> = (
  theme: ChartThemeColors,
) => ChartConfiguration<TType>;

interface ChartCanvasBaseProps {
  ariaLabel: string;
  className?: string;
}

type ChartCanvasProps<TType extends ChartType> = ChartCanvasBaseProps &
  (
    | { config: ChartConfiguration<TType>; createConfig?: never }
    | { config?: never; createConfig: ChartConfigFactory<TType> }
  );

export default function ChartCanvas<TType extends ChartType>(
  props: ChartCanvasProps<TType>,
) {
  const { ariaLabel, className } = props;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const chartRef = useRef<ChartJS<TType> | null>(null);

  const config = "config" in props ? props.config : undefined;

  const createConfig = "createConfig" in props ? props.createConfig : undefined;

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

    const buildConfig = (): ChartConfiguration<TType> => {
      if (createConfig) {
        const theme = readChartThemeColors(canvas);

        return createConfig(theme);
      }

      if (config) {
        return config;
      }

      throw new Error("ChartCanvas vyžaduje config nebo createConfig.");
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
  }, [config, createConfig]);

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

    return () => {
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
