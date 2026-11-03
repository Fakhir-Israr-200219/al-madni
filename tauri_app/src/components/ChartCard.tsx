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
  // ✅ FIX: Dono themes (Orange wali aur Black & White wali) allow kar di
  accent?: "orange" | "blue" | "green" | "purple" | "black" | "gray" | "light" | "dark";
}

// ✅ FIX: Saare colors yahan add kar diye
const accentMap = {
  orange: "from-orange-50 to-orange-100 border-orange-200 text-orange-600",
  blue: "from-blue-50 to-blue-100 border-blue-200 text-blue-600",
  green: "from-emerald-50 to-emerald-100 border-emerald-200 text-emerald-600",
  purple: "from-purple-50 to-purple-100 border-purple-200 text-purple-600",
  black: "from-gray-800 to-gray-900 border-gray-900 text-white",
  gray: "from-gray-100 to-gray-200 border-gray-300 text-gray-700",
  light: "from-gray-50 to-gray-100 border-gray-200 text-gray-500",
  dark: "from-gray-700 to-gray-800 border-gray-800 text-white",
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
  accent = "orange", // ✅ Default orange kar diya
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
      className={`bg-white rounded-xl border shadow-xs overflow-hidden flex flex-col transition-all duration-300 ${
        isFocused
          ? "border-gray-800 ring-2 ring-gray-200"
          : "border-gray-200"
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
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all cursor-pointer"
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
                  ? "text-white bg-gray-800 hover:bg-gray-900"
                  : "text-gray-400 hover:text-gray-900 hover:bg-gray-100"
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
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all cursor-pointer"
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
              <div className="w-7 h-7 rounded-full border-2 border-gray-200 border-t-gray-800 animate-spin" />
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