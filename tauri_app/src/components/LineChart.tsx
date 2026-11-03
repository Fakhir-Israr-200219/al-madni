import { useMemo } from "react";
import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

export interface LineSeries {
  label: string;
  data: number[];
  color?: string;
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
  height = 350,
  enableZoom = true,
  yPrefix = "Rs. ",
  showLegend = true,
}) => {
  const chartSeries = useMemo(() => {
    return series.map((s) => ({
      name: s.label,
      data: s.data.map((val, index) => {
        let dateVal = labels[index];
        const timestamp = isNaN(Date.parse(dateVal))
          ? new Date(2025, 0, index + 1).getTime()
          : new Date(dateVal).getTime();
        return { x: timestamp, y: val };
      }),
    }));
  }, [series, labels]);

  const chartColors = useMemo(() => {
    return series.map((s) => s.color || "#000000");
  }, [series]);

  const options: ApexOptions = useMemo(
    () => ({
      chart: {
        type: "area",
        height: height,
        fontFamily: "Inter, sans-serif",
        stacked: false,
        zoom: {
          type: "x",
          enabled: enableZoom,
          autoScaleYaxis: true,
        },
        toolbar: {
          show: true,
          autoSelected: "zoom",
          tools: {
            download: false,
            selection: true,
            zoom: true,
            zoomin: true,
            zoomout: true,
            pan: true,
            reset: true,
          },
        },
      },
      colors: chartColors,
      dataLabels: { enabled: false },
      stroke: {
        curve: "straight",
        width: 2,
      },
      markers: {
        size: 0,
        hover: { size: 5 },
      },
      fill: {
        type: "gradient",
        gradient: {
          shadeIntensity: 1,
          inverseColors: false,
          opacityFrom: 0.3,
          opacityTo: 0,
          stops: [0, 90, 100],
        },
      },
      yaxis: {
        labels: {
          style: { colors: "#6b7280", fontSize: "12px" },
          formatter: (val) => (val !== null ? `${yPrefix}${val.toLocaleString()}` : ""),
        },
      },
      xaxis: {
        type: "datetime",
        labels: {
          style: { colors: "#6b7280", fontSize: "12px" },
          datetimeUTC: false,
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
        crosshairs: {
          show: true,
          width: 1,
          position: "back",
          opacity: 0.9,
          stroke: {
            color: "#9ca3af",
            width: 1,
            dashArray: 3,
          },
        },
      },
      grid: {
        borderColor: "#e5e7eb",
        strokeDashArray: 4,
        xaxis: { lines: { show: false } },
        yaxis: { lines: { show: true } },
        // ✅ Grid ko thoda upar shift kiya taake neeche legend fit ho sake
        padding: {
          bottom: 10,
        }
      },
      
      // ✅ LEGEND FIX
      legend: {
        show: showLegend,
        position: "bottom",       
        horizontalAlign: "center", 
        showForSingleSeries: true,
        maxHeight: 50,            // Thoda kam kiya taake box se bahar na jaye
        onItemClick: {
          toggleDataSeries: true,
        },
        onItemHover: {
          highlightDataSeries: true,
        },
        markers: {
          size: 6,
          shape: "circle",
          offsetX: -2,
        },
        itemMargin: {
          horizontal: 10,
          vertical: 5,
        },
        labels: {
          colors: "#4b5563",
          useSeriesColors: false,
        },
      },
      tooltip: {
        theme: "light",
        shared: false,
        x: { format: "dd MMM" },
        y: {
          formatter: (val) => (val !== null ? `${yPrefix}${val.toLocaleString()}` : ""),
        },
      },
    }),
    [enableZoom, height, showLegend, yPrefix, chartColors]
  );

  return (
    <div className="w-full h-full flex flex-col relative pb-2">
      <ReactApexChart
        options={options}
        series={chartSeries}
        type="area"
        height="100%"
      />
    </div>
  );
};

export default LineChart;