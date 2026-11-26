import { useState, useEffect, useMemo } from "react"; // ✅ useMemo import kiya
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../app/store";
import { fetchDashboardOverview } from "../app/Slices/dashboardSlice";
import { IoTrendingUp, IoTrendingDown } from "react-icons/io5";
import {
  FaChartLine,
  FaMoneyBillWave,
  FaFileInvoiceDollar,
  FaUsers,
  FaChevronDown,
  FaChevronUp,
  FaBoxOpen,
  FaTags,
  FaBuilding,
  FaExclamationTriangle,
  FaCreditCard,
} from "react-icons/fa";
import ChartCard from "../components/ChartCard";
import ChartGrid from "../components/ChartGrid";
import LineChart from "../components/LineChart";
import TreeMapChart from "../components/TreeMapChart";

type ChartId =
  | "most-sales-employee"
  | "most-debt-employee"
  | "most-sale-product"
  | "most-sale-brand"
  | "most-sale-category"
  | "most-sale-company"
  | "most-customers-employee"
  | "most-unpaid-customers";

const Dashboard = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { overview, loading, error } = useSelector((state: RootState) => state.dashboard);

  const [showMore, setShowMore] = useState(false);
  const [focusedId, setFocusedId] = useState<ChartId>("most-sales-employee");

  useEffect(() => {
    dispatch(fetchDashboardOverview());
  }, [dispatch]);

  const toggleFocus = (id: ChartId) => {
    setFocusedId((prev) => (prev === id ? "most-sales-employee" : id));
  };

  // ✅ DYNAMIC STATS CARDS CALCULATION
  const statCards = useMemo(() => {
    if (!overview) return [];

    const { stats } = overview;

    // Sales Trend Calculation
    const prevSales = stats.previous_month_sales || 0;
    const currentSales = stats.this_month_sales || 0;
    let salesTrend = 0;
    let salesTrendPositive = true;
    let salesTrendAvailable = false;

    if (prevSales > 0) {
      salesTrend = ((currentSales - prevSales) / prevSales) * 100;
      salesTrendPositive = salesTrend >= 0;
      salesTrendAvailable = true;
    } else if (currentSales > 0) {
      salesTrend = 100;
      salesTrendPositive = true;
      salesTrendAvailable = true;
    }

    return [
      {
        title: "Available Stock",
        value: stats.current_stock.toLocaleString(),
        percentage: null,          // ❌ hardcoded 5.2 hatao
        isPositive: true,
        hasTrend: false,           // backend se data aane par true karna
      },
      {
        title: "This Month Sales",
        value: `Rs. ${stats.this_month_sales.toLocaleString()}`,
        percentage: salesTrendAvailable ? Math.abs(Number(salesTrend.toFixed(1))) : null,
        isPositive: salesTrendPositive,
        hasTrend: salesTrendAvailable,
      },
      {
        title: "Current Dues",
        value: `Rs. ${stats.current_dues.toLocaleString()}`,
        percentage: null,          // ❌ hardcoded 2.4 hatao
        isPositive: false,
        hasTrend: false,
      },
      {
        title: "Last Day Sale",
        value: `Rs. ${stats.last_day_sale.toLocaleString()}`,
        percentage: null,          // ❌ hardcoded 1.2 hatao
        isPositive: true,
        hasTrend: false,
      },
      {
        title: "Total Customers",
        value: stats.total_customers.toLocaleString(),
        percentage: null,          // ❌ hardcoded 4.0 hatao
        isPositive: true,
        hasTrend: false,
      },
    ];
  }, [overview]);

  if (loading || !overview) {
    return <div className="p-10 text-center text-text-muted font-semibold">Loading Dashboard...</div>;
  }
  if (error) {
    return <div className="p-10 text-center text-red-500 font-semibold">Error: {error}</div>;
  }

  const { charts } = overview;

  // ✅ Chart Renderer (No change)
  const renderChart = (id: ChartId, focused = false) => {
    const h = focused ? 480 : 260;
    const chartData = charts[Object.keys(charts).find(key => key === id.replace(/-/g, '_')) as keyof typeof charts];

    const cardProps = {
      "most-sales-employee": { title: "Top Employee (Sales)", icon: <FaMoneyBillWave />, color: "#f97316", accent: "orange" as const, yPrefix: "Rs. " },
      "most-debt-employee": { title: "Top Employee (Debt)", icon: <FaExclamationTriangle />, color: "#6b7280", accent: "gray" as const, yPrefix: "Rs. " },
      "most-sale-product": { title: "Top Product", icon: <FaBoxOpen />, color: "#3b82f6", accent: "blue" as const, yPrefix: "Rs. " },
      "most-sale-brand": { title: "Top Brand", icon: <FaTags />, color: "#4b5563", accent: "dark" as const, yPrefix: "Rs. " },
      "most-sale-category": { title: "Top Category", icon: <FaChartLine />, color: "#9ca3af", accent: "light" as const, yPrefix: "Rs. " },
      "most-sale-company": { title: "Top Company", icon: <FaBuilding />, color: "#111827", accent: "black" as const, yPrefix: "Rs. " },
      "most-customers-employee": { title: "Employee (Customers)", icon: <FaUsers />, color: "#10b981", accent: "green" as const, yPrefix: "" },
      "most-unpaid-customers": { title: "Unpaid Customers", icon: <FaCreditCard />, color: "#a855f7", accent: "purple" as const, yPrefix: "Rs. " },
    }[id];

    return (
      <ChartCard
        title={cardProps.title}
        subtitle="Business Insights"
        icon={cardProps.icon}
        accent={cardProps.accent}
        height={h}
        isFocused={focused}
        onFocus={() => toggleFocus(id)}
      >
        {/* ✅ Yahan LineChart ko replace karein */}
        <TreeMapChart
          labels={chartData?.labels || []}
          series={chartData?.series || []}
          color={cardProps.color}
          yPrefix={cardProps.yPrefix}
        />
      </ChartCard>
    );
  };

  const gridChartIds: ChartId[] = ["most-sales-employee", "most-debt-employee", "most-sale-product", "most-sale-brand"];
  const moreChartIds: ChartId[] = ["most-sale-category", "most-sale-company", "most-customers-employee", "most-unpaid-customers"];

  return (
    <div className="rounded-xl p-1 space-y-6">
      {/* ==================== STATS CARDS ==================== */}
      <div>
        <h2 className="text-2xl font-semibold text-text-main">Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-6">
          {statCards.map((card, index) => (
            <div
              key={index}
              style={{ transform: "translateZ(0)" }}
              className="bg-card-bg rounded-xl shadow-md hover:shadow-lg p-5 w-full transition-transform duration-200 ease-out hover:-translate-y-1 relative overflow-hidden group border border-border-col will-change-transform"
            >
              <span className="absolute right-0 top-0 h-full w-1.5 bg-linear-to-b from-teal-400 to-green-400 rounded-r-xl" />
              <span className="absolute bottom-0 left-0 h-1.25 w-full bg-linear-to-r from-teal-400 to-green-400" />
              <div className="relative z-10">
                <h4 className="text-text-muted text-sm font-medium mb-2">{card.title}</h4>
                <div className="text-2xl font-bold text-text-main mb-3">{card.value}</div>

                {card.hasTrend ? (
                  <div className={`flex items-center text-sm font-medium ${card.isPositive ? "text-green-500" : "text-red-500"}`}>
                    {card.isPositive ? <IoTrendingUp className="mr-1 text-lg" /> : <IoTrendingDown className="mr-1 text-lg" />}
                    <span className="font-bold">{card.percentage}%</span>
                    <span className="text-text-muted ml-2 font-normal">vs last month</span>
                  </div>
                ) : (
                  <div className="text-sm text-text-muted font-normal">No previous data</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Baaki code same rahega */}
      <div className="transition-all duration-300">
        {renderChart(focusedId, true)}
      </div>

      <ChartGrid columns={2}>
        {gridChartIds.filter((id) => id !== focusedId).map((id) => (
          <div key={id}>{renderChart(id)}</div>
        ))}
      </ChartGrid>

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={() => setShowMore(!showMore)}
          className={`group inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer shadow-xs ${showMore
            ? "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100 dark:bg-slate-800 dark:border-slate-700 dark:text-orange-400"
            : "bg-card-bg border-border-col text-text-muted hover:bg-gray-50 dark:hover:bg-slate-800"
            }`}
        >
          {showMore ? <FaChevronUp className="text-[10px]" /> : <FaChevronDown className="text-[10px]" />}
          <span>{showMore ? "Show Less" : "Show More Charts"}</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 text-[10px] font-bold">
            {showMore ? moreChartIds.length : `+${moreChartIds.length}`}
          </span>
        </button>
      </div>

      {showMore && (
        <ChartGrid columns={2}>
          {moreChartIds.filter((id) => id !== focusedId).map((id) => (
            <div key={id}>{renderChart(id)}</div>
          ))}
        </ChartGrid>
      )}
    </div>
  );
};

export default Dashboard;