import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import type { ChartOptions, ChartData } from "chart.js";
import "./chartSetup"; // global registration

export interface LineSeries {
  label: string;
  data: number[];
  color: string;
  fill?: boolean;
}

interface LineChartProps {
  labels: string[];
  series: LineSeries[];
  height?: number | string;
  enableZoom?: boolean;
  yPrefix?: string;
  showLegend?: boolean;
}

const LineChart: React.FC<LineChartProps> = ({
  labels,
  series,
  height = 300,
  enableZoom = true,
  yPrefix = "Rs. ",
  showLegend = true,
}) => {
  const data: ChartData<"line"> = useMemo(
    () => ({
      labels,
      datasets: series.map((s) => ({
        label: s.label,
        data: s.data,
        borderColor: s.color,
        backgroundColor: s.fill ? `${s.color}20` : "transparent",
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHoverBackgroundColor: s.color,
        pointHoverBorderColor: "#fff",
        pointHoverBorderWidth: 2,
        tension: 0.35,
        fill: s.fill ?? false,
      })),
    }),
    [labels, series]
  );

  const options: ChartOptions<"line"> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: {
          display: showLegend,
          position: "top" as const,
          align: "end" as const,
          labels: {
            boxWidth: 8,
            boxHeight: 8,
            usePointStyle: true,
            pointStyle: "circle",
            padding: 12,
            font: { size: 11 },
          },
        },
        tooltip: {
          backgroundColor: "rgba(17, 24, 39, 0.95)",
          titleColor: "#fff",
          bodyColor: "#fff",
          padding: 10,
          cornerRadius: 8,
          titleFont: { size: 11, weight: "bold" },
          bodyFont: { size: 11 },
          displayColors: true,
          boxWidth: 8,
          boxHeight: 8,
          boxPadding: 4,
          callbacks: {
            label: (ctx) =>
              `${ctx.dataset.label}: ${yPrefix}${Number(
                ctx.parsed.y
              ).toLocaleString()}`,
          },
        },
        zoom: enableZoom
          ? {
              zoom: {
                wheel: { enabled: true },
                pinch: { enabled: true },
                mode: "x" as const,
              },
              pan: {
                enabled: true,
                mode: "x" as const,
              },
              limits: {
                x: { min: "original" as const, max: "original" as const },
              },
            }
          : undefined,
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { size: 10 },
            maxRotation: 0,
            autoSkipPadding: 20,
          },
        },
        y: {
          grid: { color: "#f3f4f6" },
          ticks: {
            font: { size: 10 },
            callback: (v) => `${yPrefix}${Number(v).toLocaleString()}`,
          },
        },
      },
    }),
    [enableZoom, showLegend, yPrefix]
  );

  return (
    <div style={{ height }} className="w-full relative">
      <Line data={data} options={options} />
    </div>
  );
};

export default LineChart;