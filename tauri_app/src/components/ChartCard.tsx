import { useRef, ReactNode } from "react";
import { Chart } from "chart.js";
import {
  FaChartLine,
  FaExpand,
  FaCompress,
  FaRedo,
  FaExclamationTriangle,
  FaBullseye,
} from "react-icons/fa";

interface ChartCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  loading?: boolean;
  error?: string;
  empty?: boolean;
  emptyMessage?: string;
  height?: number | string;
  enableResetZoom?: boolean;
  onExpand?: () => void;
  isExpanded?: boolean;
  // ✅ NEW: Focus (hero) mode
  onFocus?: () => void;
  isFocused?: boolean;
  focusedHeight?: number | string;
  accent?: "orange" | "blue" | "green" | "purple";
}

const accentMap = {
  orange: "from-orange-50 to-orange-100 border-orange-200 text-orange-600",
  blue: "from-blue-50 to-blue-100 border-blue-200 text-blue-600",
  green: "from-emerald-50 to-emerald-100 border-emerald-200 text-emerald-600",
  purple: "from-purple-50 to-purple-100 border-purple-200 text-purple-600",
};

const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  icon,
  actions,
  children,
  loading = false,
  error,
  empty = false,
  emptyMessage = "No data available.",
  height = 300,
  enableResetZoom = true,
  onExpand,
  isExpanded = false,
  onFocus,
  isFocused = false,
  focusedHeight = 480,
  accent = "orange",
}) => {
  const chartWrapperRef = useRef<HTMLDivElement>(null);

  const handleResetZoom = () => {
    const canvas = chartWrapperRef.current?.querySelector("canvas");
    if (canvas) {
      const chart = Chart.getChart(canvas);
      if (chart && "resetZoom" in chart) {
        (chart as any).resetZoom();
      }
    }
  };

  // Use focused height when in focus mode
  const currentHeight = isFocused ? focusedHeight : height;

  return (
    <div
      className={`bg-white rounded-xl border shadow-xs overflow-hidden flex flex-col transition-all duration-300 ${
        isFocused
          ? "border-orange-300 ring-2 ring-orange-100"
          : "border-gray-100"
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg bg-gradient-to-br ${accentMap[accent]} border flex items-center justify-center shrink-0`}
          >
            {icon || <FaChartLine className="text-xs" />}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-gray-900 truncate leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[10px] text-gray-400 truncate leading-tight">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {actions}

          {enableResetZoom && !loading && !error && !empty && (
            <button
              type="button"
              onClick={handleResetZoom}
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer"
              title="Reset zoom"
            >
              <FaRedo className="text-[10px]" />
            </button>
          )}

          {/* ✅ NEW: Focus / Unfocus toggle */}
          {onFocus && !loading && !error && !empty && (
            <button
              type="button"
              onClick={onFocus}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                isFocused
                  ? "text-orange-600 bg-orange-50 hover:bg-orange-100"
                  : "text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              }`}
              title={isFocused ? "Close focus view" : "Focus chart (expand to top)"}
            >
              {isFocused ? (
                <FaCompress className="text-[10px]" />
              ) : (
                <FaBullseye className="text-[10px]" />
              )}
            </button>
          )}

          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer"
              title={isExpanded ? "Collapse" : "Expand"}
            >
              {isExpanded ? (
                <FaCompress className="text-[10px]" />
              ) : (
                <FaExpand className="text-[10px]" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 min-h-0" ref={chartWrapperRef}>
        {loading ? (
          <div
            style={{ height: currentHeight }}
            className="flex items-center justify-center"
          >
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <div className="w-7 h-7 rounded-full border-2 border-gray-200 border-t-orange-500 animate-spin" />
              <p className="text-[11px]">Loading chart...</p>
            </div>
          </div>
        ) : error ? (
          <div
            style={{ height: currentHeight }}
            className="flex items-center justify-center"
          >
            <div className="flex flex-col items-center gap-2 text-red-500">
              <FaExclamationTriangle className="text-xl" />
              <p className="text-[11px] text-center max-w-xs">{error}</p>
            </div>
          </div>
        ) : empty ? (
          <div
            style={{ height: currentHeight }}
            className="flex items-center justify-center"
          >
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <FaChartLine className="text-xl text-gray-300" />
              <p className="text-[11px] text-center max-w-xs">{emptyMessage}</p>
            </div>
          </div>
        ) : (
          <div style={{ height: currentHeight }}>{children}</div>
        )}
      </div>
    </div>
  );
};

export default ChartCard;