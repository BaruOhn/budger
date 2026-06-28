// src/components/charts/ChartCanvas.tsx
"use client";

import { useEffect, useRef } from "react";
import {
  Chart as ChartJS,
  type ChartConfiguration,
  type ChartType,
} from "chart.js";
import { cn } from "@/lib/utils";
import { registerChartJs } from "@/lib/charts/registerChartJs";

interface ChartCanvasProps<TType extends ChartType> {
  config: ChartConfiguration<TType>;
  ariaLabel: string;
  className?: string;
}

export default function ChartCanvas<TType extends ChartType>({
  config,
  ariaLabel,
  className,
}: ChartCanvasProps<TType>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<ChartJS<TType> | null>(null);

  useEffect(() => {
    registerChartJs();

    if (!canvasRef.current) return;

    chartRef.current?.destroy();

    const chart = new ChartJS(canvasRef.current, config);
    chartRef.current = chart;

    return () => {
      chart.destroy();
      chartRef.current = null;
    };
  }, [config]);

  return (
    <div className={cn("relative", className)}>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />
    </div>
  );
}