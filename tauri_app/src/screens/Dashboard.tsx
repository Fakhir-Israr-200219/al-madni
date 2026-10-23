import { useState } from "react";
import { IoTrendingUp, IoTrendingDown } from "react-icons/io5";
import {
  FaChartLine,
  FaMoneyBillWave,
  FaFileInvoiceDollar,
  FaUsers,
  FaChevronDown,
  FaChevronUp,
} from "react-icons/fa";
import ChartCard from "../components/ChartCard";
import ChartGrid from "../components/ChartGrid";
import LineChart from "../components/LineChart";

// =====================================================
// DUMMY DATA
// =====================================================
const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const salesData = [4200, 5300, 4800, 6100, 7200, 6800, 8100, 9200, 8800, 10500, 11200, 12500];
const paidData = [3800, 4900, 4500, 5800, 6700, 6400, 7800, 8800, 8400, 10000, 10800, 12000];
const invoiceCountData = [12, 18, 15, 22, 25, 23, 28, 32, 30, 35, 38, 42];

const weeklySales = [1200, 1450, 1300, 1650, 1900, 1750, 2100];
const weeklyPaid = [1100, 1350, 1200, 1550, 1800, 1650, 2000];

const customerData = [3, 5, 4, 6, 7, 5, 8];
const dueData = [4200, 3800, 5200, 4600, 5800, 5400, 6200];

// =====================================================
// Chart IDs (grid + showMore charts, all focusable)
// =====================================================
type ChartId =
  | "weekly-sales"
  | "weekly-payments"
  | "new-customers"
  | "dues"
  | "sales-vs-paid"
  | "invoice-count";

const Dashboard = () => {
  const [showMore, setShowMore] = useState(false);
  const [focusedId, setFocusedId] = useState<ChartId | null>(null);

  const toggleFocus = (id: ChartId) => {
    setFocusedId((prev) => (prev === id ? null : id));
  };

  // =====================================================
  // Reusable chart renderer
  // =====================================================
  const renderChart = (id: ChartId, focused = false) => {
    const h = focused ? 480 : 260;

    switch (id) {
      case "weekly-sales":
        return (
          <ChartCard
            title="Weekly Sales"
            subtitle="Last 7 days"
            icon={<FaMoneyBillWave className="text-xs" />}
            accent="orange"
            height={h}
            enableResetZoom
            isFocused={focused}
            onFocus={() => toggleFocus(id)}
          >
            <LineChart
              labels={days}
              series={[{ label: "Sales", data: weeklySales, color: "#f97316", fill: true }]}
              height="100%"
            />
          </ChartCard>
        );

      case "weekly-payments":
        return (
          <ChartCard
            title="Weekly Payments"
            subtitle="Last 7 days"
            icon={<FaChartLine className="text-xs" />}
            accent="green"
            height={h}
            enableResetZoom
            isFocused={focused}
            onFocus={() => toggleFocus(id)}
          >
            <LineChart
              labels={days}
              series={[{ label: "Payments", data: weeklyPaid, color: "#10b981", fill: true }]}
              height="100%"
            />
          </ChartCard>
        );

      case "new-customers":
        return (
          <ChartCard
            title="New Customers"
            subtitle="Last 7 days"
            icon={<FaUsers className="text-xs" />}
            accent="blue"
            height={h}
            enableResetZoom
            isFocused={focused}
            onFocus={() => toggleFocus(id)}
          >
            <LineChart
              labels={days}
              series={[{ label: "Customers", data: customerData, color: "#3b82f6", fill: true }]}
              height="100%"
              yPrefix=""
            />
          </ChartCard>
        );

      case "dues":
        return (
          <ChartCard
            title="Outstanding Dues"
            subtitle="Last 7 days"
            icon={<FaFileInvoiceDollar className="text-xs" />}
            accent="purple"
            height={h}
            enableResetZoom
            isFocused={focused}
            onFocus={() => toggleFocus(id)}
          >
            <LineChart
              labels={days}
              series={[{ label: "Dues", data: dueData, color: "#a855f7", fill: true }]}
              height="100%"
            />
          </ChartCard>
        );

      // ✅ NEW: Show More charts
      case "sales-vs-paid":
        return (
          <ChartCard
            title="Sales vs Paid"
            subtitle="Comparison — last 12 months"
            icon={<FaMoneyBillWave className="text-xs" />}
            accent="orange"
            height={h}
            enableResetZoom
            isFocused={focused}
            onFocus={() => toggleFocus(id)}
          >
            <LineChart
              labels={months}
              series={[
                { label: "Sales", data: salesData, color: "#f97316" },
                { label: "Paid", data: paidData, color: "#10b981" },
              ]}
              height="100%"
            />
          </ChartCard>
        );

      case "invoice-count":
        return (
          <ChartCard
            title="Invoice Count"
            subtitle="Last 12 months"
            icon={<FaFileInvoiceDollar className="text-xs" />}
            accent="blue"
            height={h}
            enableResetZoom
            isFocused={focused}
            onFocus={() => toggleFocus(id)}
          >
            <LineChart
              labels={months}
              series={[
                { label: "Invoices", data: invoiceCountData, color: "#3b82f6", fill: true },
              ]}
              height="100%"
              yPrefix=""
            />
          </ChartCard>
        );
    }
  };

  const gridChartIds: ChartId[] = [
    "weekly-sales",
    "weekly-payments",
    "new-customers",
    "dues",
  ];

  const moreChartIds: ChartId[] = ["sales-vs-paid", "invoice-count"];

  return (
    <div className="bg-white/70 rounded-xl p-5 space-y-6">
      {/* ==================== STATS CARDS ==================== */}
      <div>
        <h2 className="text-2xl font-semibold">Overview</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-6">
          {[
            { title: "Total Sales", value: "$40,689", percentage: 8.5, isPositive: true },
            { title: "Total Orders", value: "10,293", percentage: 8.5, isPositive: true },
            { title: "Active Vendors", value: "1,000", percentage: 8.5, isPositive: false },
            { title: "New Customers", value: "255", percentage: 8.5, isPositive: false },
            { title: "Pending Returns", value: "4,578", percentage: 8.5, isPositive: true },
          ].map((card, index) => (
            <div
              key={index}
              style={{ transform: "translateZ(0)" }}
              className="bg-white rounded-xl shadow-md hover:shadow-lg p-5 w-full
                transition-[transform,box-shadow] duration-200 ease-out
                hover:-translate-y-1 relative overflow-hidden group
                border border-gray-100 will-change-transform"
            >
              <span className="absolute right-0 top-0 h-full w-[6px] bg-gradient-to-b from-teal-400 to-green-400 rounded-r-xl" />
              <span className="absolute bottom-0 left-0 h-[5px] w-full bg-gradient-to-r from-teal-400 to-green-400" />

              <div className="relative z-10">
                <h4 className="text-gray-500 text-sm font-medium mb-2">{card.title}</h4>
                <div className="text-2xl font-bold text-gray-800 mb-3">{card.value}</div>
                <div
                  className={`flex items-center text-sm font-medium ${
                    card.isPositive ? "text-green-500" : "text-red-500"
                  }`}
                >
                  {card.isPositive ? (
                    <IoTrendingUp className="mr-1 text-lg" />
                  ) : (
                    <IoTrendingDown className="mr-1 text-lg" />
                  )}
                  <span className="font-bold">{card.percentage}%</span>
                  <span className="text-gray-400 ml-2 font-normal">vs yesterday</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ==================== TOP FEATURE SLOT ==================== */}
      <div className="transition-all duration-300">
        {focusedId ? (
          renderChart(focusedId, true)
        ) : (
          <ChartCard
            title="Sales & Payments Overview"
            subtitle="Last 12 months — scroll to zoom, drag to pan"
            icon={<FaChartLine className="text-xs" />}
            accent="orange"
            height={480}
            enableResetZoom={true}
          >
            <LineChart
              labels={months}
              series={[
                { label: "Sales", data: salesData, color: "#f97316", fill: true },
                { label: "Payments", data: paidData, color: "#10b981", fill: false },
                { label: "Invoices", data: invoiceCountData, color: "#3b82f6", fill: false },
              ]}
              height="100%"
              enableZoom
            />
          </ChartCard>
        )}
      </div>

      {/* ==================== GRID (2 per row) ==================== */}
      <ChartGrid columns={2}>
        {gridChartIds
          .filter((id) => id !== focusedId)
          .map((id) => (
            <div key={id}>{renderChart(id)}</div>
          ))}
      </ChartGrid>

      {/* ==================== SHOW MORE BUTTON ==================== */}
      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={() => setShowMore(!showMore)}
          className={`group inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer shadow-xs ${
            showMore
              ? "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
              : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300"
          }`}
        >
          {showMore ? (
            <FaChevronUp className="text-[10px] transition-transform" />
          ) : (
            <FaChevronDown className="text-[10px] transition-transform" />
          )}
          <span>{showMore ? "Show Less" : "Show More Charts"}</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-bold group-hover:bg-gray-200 transition-colors">
            {showMore ? moreChartIds.length : `+${moreChartIds.length}`}
          </span>
        </button>
      </div>

      {/* ==================== MORE CHARTS (focusable) ==================== */}
      {showMore && (
        <ChartGrid columns={2}>
          {moreChartIds
            .filter((id) => id !== focusedId)  // focused ho toh grid se hide
            .map((id) => (
              <div key={id}>{renderChart(id)}</div>
            ))}
        </ChartGrid>
      )}
    </div>
  );
};

export default Dashboard;