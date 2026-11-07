import React, { useEffect, useState } from "react";
import { Treemap, ResponsiveContainer, Tooltip } from "recharts";

interface TreeMapChartProps {
  labels: string[];
  series: number[];
  color: string;
  yPrefix?: string;
}

// ✅ Light Theme Colors (Deep & Vibrant)
const LIGHT_COLORS = [
  "#ea580c", // Orange
  "#2563eb", // Blue
  "#059669", // Emerald
  "#4f46e5", // Indigo
  "#7c3aed", // Purple
  "#0284c7", // Sky
  "#d97706", // Amber
  "#db2777", // Pink
  "#0d9488", // Teal
  "#475569", // Slate
];

// ✅ Dark Theme Colors (Soft & Muted)
const DARK_COLORS = [
  "#f97316", // Orange
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#6366f1", // Indigo
  "#8b5cf6", // Purple
  "#0ea5e9", // Sky
  "#f59e0b", // Amber
  "#ec4899", // Pink
  "#14b8a6", // Teal
  "#94a3b8", // Slate
];

const TreeMapChart: React.FC<TreeMapChartProps> = ({ labels, series, yPrefix = "" }) => {
  const [isDark, setIsDark] = useState(false);

  // ✅ Check karein ke Dark Mode on hai ya off
  useEffect(() => {
    const checkDarkMode = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    
    checkDarkMode(); // Pehli baar check karein
    
    // Agar user dynamically theme change kare toh listen karein
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    
    return () => observer.disconnect();
  }, []);

  const currentColors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const data = labels.map((label, index) => ({
    name: label,
    size: series[index] || 0,
  }));

  const CustomizedContent = (props: any) => {
    const { x, y, width, height, name, size, index } = props;
    
    // ✅ Current Theme ke hisaab se color pick karein
    const fillColor = currentColors[index % currentColors.length];
    
    const showText = width > 70 && height > 45; 

    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          style={{
            fill: fillColor,
            stroke: "var(--color-card-bg)",
            strokeWidth: 2,
            opacity: 0.95,
            transition: "all 0.3s ease"
          }}
          className="hover:opacity-100 hover:brightness-110 cursor-pointer"
        />
        
        {showText && (
          <foreignObject x={x} y={y} width={width} height={height}>
            <div 
              className="w-full h-full flex flex-col items-center justify-center p-1.5 text-center overflow-hidden"
              style={{ pointerEvents: "none" }}
            >
              <span 
                className="text-white font-semibold text-[11px] sm:text-xs leading-tight drop-shadow-sm line-clamp-2"
                title={name}
              >
                {name}
              </span>
              <span className="text-white/95 text-[10px] font-bold mt-1 drop-shadow-sm">
                {yPrefix}{Number(size).toLocaleString()}
              </span>
            </div>
          </foreignObject>
        )}
      </g>
    );
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card-bg border border-border-col shadow-lg rounded-lg px-3 py-2 text-text-main text-xs z-50">
          <p className="font-bold text-[13px] mb-1 text-orange-600 dark:text-orange-400">
            {data.name}
          </p>
          <p className="text-text-muted">
            Total: <span className="font-bold text-text-main">{yPrefix}{Number(data.size).toLocaleString()}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  if (data.length === 0) {
    return <div className="h-full flex items-center justify-center text-xs text-text-muted">No data available</div>;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <Treemap
        data={data}
        dataKey="size"
        aspectRatio={4 / 3}
        stroke="var(--color-card-bg)"
        content={<CustomizedContent />}
        isAnimationActive={true}
      >
        <Tooltip content={<CustomTooltip />} />
      </Treemap>
    </ResponsiveContainer>
  );
};

export default TreeMapChart;