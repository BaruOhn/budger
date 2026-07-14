"use client";

import {
  useEffect,
  useRef,
} from "react";

import {
  Chart as ChartJS,
  type ChartConfiguration,
  type ChartType,
} from "chart.js";

import { cn } from "@/lib/utils";

import {
  registerChartJs,
} from "@/lib/charts/registerChartJs";

import {
  readChartThemeColors,
  type ChartThemeColors,
} from "@/styles/chartTheme";

export type ChartConfigFactory<
  TType extends ChartType,
> = (
  theme: ChartThemeColors,
) => ChartConfiguration<TType>;

interface ChartCanvasBaseProps {
  ariaLabel: string;
  className?: string;
}

type ChartCanvasProps<
  TType extends ChartType,
> = ChartCanvasBaseProps &
  (
    | {
        config: ChartConfiguration<TType>;
        createConfig?: never;
      }
    | {
        config?: never;
        createConfig: ChartConfigFactory<TType>;
      }
  );

export default function ChartCanvas<
  TType extends ChartType,
>(
  props: ChartCanvasProps<TType>,
) {
  const {
    ariaLabel,
    className,
  } = props;

  const canvasRef =
    useRef<HTMLCanvasElement | null>(
      null,
    );

  const chartRef =
    useRef<ChartJS<TType> | null>(
      null,
    );

  const config =
    "config" in props
      ? props.config
      : undefined;

  const createConfig =
    "createConfig" in props
      ? props.createConfig
      : undefined;

  useEffect(() => {
    registerChartJs();

    const canvas =
      canvasRef.current;

    if (!canvas) {
      return;
    }

    const buildConfig =
      (): ChartConfiguration<TType> => {
        if (createConfig) {
          const theme =
            readChartThemeColors(
              canvas,
            );

          return createConfig(theme);
        }

        if (config) {
          return config;
        }

        throw new Error(
          "ChartCanvas vyžaduje config nebo createConfig.",
        );
      };

    const renderChart = () => {
      chartRef.current?.destroy();

      chartRef.current =
        new ChartJS<TType>(
          canvas,
          buildConfig(),
        );
    };

    renderChart();

    /*
     * Téma je class-based:
     * <html class="dark">
     *
     * Při změně class atributu znovu načteme
     * CSS custom properties a graf překreslíme.
     */
    const themeObserver =
      createConfig
        ? new MutationObserver(
            () => {
              renderChart();
            },
          )
        : null;

    themeObserver?.observe(
      document.documentElement,
      {
        attributes: true,
        attributeFilter: [
          "class",
          "style",
        ],
      },
    );

    return () => {
      themeObserver?.disconnect();

      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [
    config,
    createConfig,
  ]);

  return (
    <div
      className={cn(
        "relative min-h-0 min-w-0",
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
      />
    </div>
  );
}