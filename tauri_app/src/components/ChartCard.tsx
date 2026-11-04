import { useRef, ReactNode } from "react";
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
  onResetZoom?: () => void;
  onExpand?: () => void;
  isExpanded?: boolean;
  onFocus?: () => void;
  isFocused?: boolean;
  focusedHeight?: number | string;
  accent?: "orange" | "blue" | "green" | "purple" | "black" | "gray" | "light" | "dark";
}

// ✅ FIX: Colors mein dark mode ke liye 'dark:' prefix add kiya hai
const accentMap = {
  orange: "from-orange-50 to-orange-100 border-orange-200 text-orange-600 dark:from-orange-900/20 dark:to-orange-800/20 dark:border-orange-900/50 dark:text-orange-400",
  blue: "from-blue-50 to-blue-100 border-blue-200 text-blue-600 dark:from-blue-900/20 dark:to-blue-800/20 dark:border-blue-900/50 dark:text-blue-400",
  green: "from-emerald-50 to-emerald-100 border-emerald-200 text-emerald-600 dark:from-emerald-900/20 dark:to-emerald-800/20 dark:border-emerald-900/50 dark:text-emerald-400",
  purple: "from-purple-50 to-purple-100 border-purple-200 text-purple-600 dark:from-purple-900/20 dark:to-purple-800/20 dark:border-purple-900/50 dark:text-purple-400",
  black: "from-gray-800 to-gray-900 border-gray-900 text-white dark:from-slate-700 dark:to-slate-800 dark:border-slate-700 dark:text-slate-200",
  gray: "from-gray-100 to-gray-200 border-gray-300 text-gray-700 dark:from-slate-800 dark:to-slate-700 dark:border-slate-700 dark:text-slate-300",
  light: "from-gray-50 to-gray-100 border-gray-200 text-gray-500 dark:from-slate-800 dark:to-slate-700 dark:border-slate-700 dark:text-slate-400",
  dark: "from-gray-700 to-gray-800 border-gray-800 text-white dark:from-slate-600 dark:to-slate-700 dark:border-slate-600 dark:text-slate-200",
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
  onResetZoom,
  onExpand,
  isExpanded = false,
  onFocus,
  isFocused = false,
  focusedHeight = 480,
  accent = "orange",
}) => {
  const chartWrapperRef = useRef<HTMLDivElement>(null);

  const handleResetZoom = () => {
    if (onResetZoom) {
      onResetZoom();
      return;
    }
    const resetEvent = new CustomEvent("apexcharts-reset-zoom");
    chartWrapperRef.current?.dispatchEvent(resetEvent);
  };

  const currentHeight = isFocused ? focusedHeight : height;

  return (
    <div
      className={`bg-card-bg rounded-xl border shadow-xs overflow-hidden flex flex-col transition-all duration-300 ${
        isFocused
          ? "border-orange-500 ring-2 ring-orange-200 dark:ring-orange-900/50" // ✅ Focus ring theme color
          : "border-border-col"
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-border-col flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg bg-gradient-to-br ${accentMap[accent]} border flex items-center justify-center shrink-0`}
          >
            {icon || <FaChartLine className="text-xs" />}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-text-main truncate leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[10px] text-text-muted truncate leading-tight">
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
              className="p-1.5 rounded-md text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
              title="Reset zoom"
            >
              <FaRedo className="text-[10px]" />
            </button>
          )}

          {onFocus && !loading && !error && !empty && (
            <button
              type="button"
              onClick={onFocus}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                isFocused
                  ? "text-white bg-orange-600 hover:bg-orange-700 dark:bg-orange-500 dark:hover:bg-orange-600"
                  : "text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700"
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
              className="p-1.5 rounded-md text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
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
            <div className="flex flex-col items-center gap-2 text-text-muted">
              <div className="w-7 h-7 rounded-full border-2 border-gray-200 dark:border-slate-700 border-t-orange-500 animate-spin" />
              <p className="text-[11px]">Loading chart...</p>
            </div>
          </div>
        ) : error ? (
          <div
            style={{ height: currentHeight }}
            className="flex items-center justify-center"
          >
            <div className="flex flex-col items-center gap-2 text-red-500 dark:text-red-400">
              <FaExclamationTriangle className="text-xl" />
              <p className="text-[11px] text-center max-w-xs">{error}</p>
            </div>
          </div>
        ) : empty ? (
          <div
            style={{ height: currentHeight }}
            className="flex items-center justify-center"
          >
            <div className="flex flex-col items-center gap-2 text-text-muted">
              <FaChartLine className="text-xl text-gray-300 dark:text-slate-600" />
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