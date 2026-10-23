import { ReactNode } from "react";

interface ChartGridProps {
  children: ReactNode;
  columns?: 1 | 2 | 3 | 4;
  gap?: "sm" | "md" | "lg";
}

const gapMap = { sm: "gap-3", md: "gap-4", lg: "gap-5" };
const colMap = {
  1: "grid-cols-1",
  2: "grid-cols-1 lg:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 md:grid-cols-2 xl:grid-cols-4",
};

const ChartGrid: React.FC<ChartGridProps> = ({
  children,
  columns = 2,
  gap = "md",
}) => {
  return (
    <div className={`grid ${colMap[columns]} ${gapMap[gap]} w-full`}>
      {children}
    </div>
  );
};

export default ChartGrid;