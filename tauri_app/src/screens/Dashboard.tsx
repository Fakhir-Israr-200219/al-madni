// import { useState } from "react";
// import { IoTrendingUp, IoTrendingDown } from "react-icons/io5";
// import {
//   FaChartLine,
//   FaMoneyBillWave,
//   FaFileInvoiceDollar,
//   FaUsers,
//   FaChevronDown,
//   FaChevronUp,
// } from "react-icons/fa";
// import ChartCard from "../components/ChartCard";
// import ChartGrid from "../components/ChartGrid";
// import LineChart from "../components/LineChart";

// // =====================================================
// // DUMMY DATA
// // =====================================================
// const months = [
//   "Jan", "Feb", "Mar", "Apr", "May", "Jun",
//   "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
// ];
// const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// const salesData = [4200, 5300, 4800, 6100, 7200, 6800, 8100, 9200, 8800, 10500, 11200, 12500];
// const paidData = [3800, 4900, 4500, 5800, 6700, 6400, 7800, 8800, 8400, 10000, 10800, 12000];
// const invoiceCountData = [12, 18, 15, 22, 25, 23, 28, 32, 30, 35, 38, 42];

// const weeklySales = [1200, 1450, 1300, 1650, 1900, 1750, 2100];
// const weeklyPaid = [1100, 1350, 1200, 1550, 1800, 1650, 2000];

// const customerData = [3, 5, 4, 6, 7, 5, 8];
// const dueData = [4200, 3800, 5200, 4600, 5800, 5400, 6200];

// // =====================================================
// // ✅ MAIN CHART ID ADD KIYA
// // =====================================================
// type ChartId =
//   | "main-chart"
//   | "weekly-sales"
//   | "weekly-payments"
//   | "new-customers"
//   | "dues"
//   | "sales-vs-paid"
//   | "invoice-count";

// const Dashboard = () => {
//   const [showMore, setShowMore] = useState(false);
//   // Default mein Main Chart focused rahega
//   const [focusedId, setFocusedId] = useState<ChartId>("main-chart");

//   const toggleFocus = (id: ChartId) => {
//     // Agar same chart par click kiya toh wapas Main Chart par le aao
//     setFocusedId((prev) => (prev === id ? "main-chart" : id));
//   };

//   // =====================================================
//   // Reusable chart renderer
//   // =====================================================
//   const renderChart = (id: ChartId, focused = false) => {
//     const h = focused ? 480 : 260;

//     switch (id) {
//       case "main-chart":
//         return (
//           <ChartCard
//             title="Sales & Payments Overview"
//             subtitle="Last 12 months — scroll to zoom, drag to pan"
//             icon={<FaChartLine className="text-xs" />}
//             accent="orange"
//             height={h}
//             isFocused={focused}
//             onFocus={() => toggleFocus(id)}
//           >
//             <LineChart
//               labels={months}
//               series={[
//                 { label: "Sales", data: salesData, color: "#f97316", fill: true },
//                 { label: "Payments", data: paidData, color: "#10b981", fill: false },
//                 { label: "Invoices", data: invoiceCountData, color: "#3b82f6", fill: false },
//               ]}
//               height="100%"
//               enableZoom
//             />
//           </ChartCard>
//         );

//       case "weekly-sales":
//         return (
//           <ChartCard
//             title="Weekly Sales"
//             subtitle="Last 7 days"
//             icon={<FaMoneyBillWave className="text-xs" />}
//             accent="orange"
//             height={h}
//             isFocused={focused}
//             onFocus={() => toggleFocus(id)}
//           >
//             <LineChart
//               labels={days}
//               series={[{ label: "Sales", data: weeklySales, color: "#f97316", fill: true }]}
//               height="100%"
//             />
//           </ChartCard>
//         );

//       case "weekly-payments":
//         return (
//           <ChartCard
//             title="Weekly Payments"
//             subtitle="Last 7 days"
//             icon={<FaChartLine className="text-xs" />}
//             accent="green"
//             height={h}
//             isFocused={focused}
//             onFocus={() => toggleFocus(id)}
//           >
//             <LineChart
//               labels={days}
//               series={[{ label: "Payments", data: weeklyPaid, color: "#10b981", fill: true }]}
//               height="100%"
//             />
//           </ChartCard>
//         );

//       case "new-customers":
//         return (
//           <ChartCard
//             title="New Customers"
//             subtitle="Last 7 days"
//             icon={<FaUsers className="text-xs" />}
//             accent="blue"
//             height={h}
//             isFocused={focused}
//             onFocus={() => toggleFocus(id)}
//           >
//             <LineChart
//               labels={days}
//               series={[{ label: "Customers", data: customerData, color: "#3b82f6", fill: true }]}
//               height="100%"
//               yPrefix=""
//             />
//           </ChartCard>
//         );

//       case "dues":
//         return (
//           <ChartCard
//             title="Outstanding Dues"
//             subtitle="Last 7 days"
//             icon={<FaFileInvoiceDollar className="text-xs" />}
//             accent="purple"
//             height={h}
//             isFocused={focused}
//             onFocus={() => toggleFocus(id)}
//           >
//             <LineChart
//               labels={days}
//               series={[{ label: "Dues", data: dueData, color: "#a855f7", fill: true }]}
//               height="100%"
//             />
//           </ChartCard>
//         );

//       case "sales-vs-paid":
//         return (
//           <ChartCard
//             title="Sales vs Paid"
//             subtitle="Comparison — last 12 months"
//             icon={<FaMoneyBillWave className="text-xs" />}
//             accent="orange"
//             height={h}
//             isFocused={focused}
//             onFocus={() => toggleFocus(id)}
//           >
//             <LineChart
//               labels={months}
//               series={[
//                 { label: "Sales", data: salesData, color: "#f97316" },
//                 { label: "Paid", data: paidData, color: "#10b981" },
//               ]}
//               height="100%"
//             />
//           </ChartCard>
//         );

//       case "invoice-count":
//         return (
//           <ChartCard
//             title="Invoice Count"
//             subtitle="Last 12 months"
//             icon={<FaFileInvoiceDollar className="text-xs" />}
//             accent="blue"
//             height={h}
//             isFocused={focused}
//             onFocus={() => toggleFocus(id)}
//           >
//             <LineChart
//               labels={months}
//               series={[
//                 { label: "Invoices", data: invoiceCountData, color: "#3b82f6", fill: true },
//               ]}
//               height="100%"
//               yPrefix=""
//             />
//           </ChartCard>
//         );
//     }
//   };

//   // ✅ Saare charts ki list (Main chart bhi shamil hai)
//   const allChartIds: ChartId[] = [
//     "main-chart",
//     "weekly-sales",
//     "weekly-payments",
//     "new-customers",
//     "dues",
//     "sales-vs-paid",
//     "invoice-count",
//   ];

//   const moreChartIds: ChartId[] = ["sales-vs-paid", "invoice-count"];

//   return (
//     <div className="bg-white/70 rounded-xl p-5 space-y-6">
//       {/* ==================== STATS CARDS ==================== */}
//       <div>
//         <h2 className="text-2xl font-semibold">Overview</h2>

//         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-6">
//           {[
//             { title: "Total Sales", value: "$40,689", percentage: 8.5, isPositive: true },
//             { title: "Total Orders", value: "10,293", percentage: 8.5, isPositive: true },
//             { title: "Active Vendors", value: "1,000", percentage: 8.5, isPositive: false },
//             { title: "New Customers", value: "255", percentage: 8.5, isPositive: false },
//             { title: "Pending Returns", value: "4,578", percentage: 8.5, isPositive: true },
//           ].map((card, index) => (
//             <div
//               key={index}
//               style={{ transform: "translateZ(0)" }}
//               className="bg-white rounded-xl shadow-md hover:shadow-lg p-5 w-full
//                 transition-[transform,box-shadow] duration-200 ease-out
//                 hover:-translate-y-1 relative overflow-hidden group
//                 border border-gray-100 will-change-transform"
//             >
//               <span className="absolute right-0 top-0 h-full w-1.5 bg-linear-to-b from-teal-400 to-green-400 rounded-r-xl" />
//               <span className="absolute bottom-0 left-0 h-1.25 w-full bg-linear-to-r from-teal-400 to-green-400" />

//               <div className="relative z-10">
//                 <h4 className="text-gray-500 text-sm font-medium mb-2">{card.title}</h4>
//                 <div className="text-2xl font-bold text-gray-800 mb-3">{card.value}</div>
//                 <div
//                   className={`flex items-center text-sm font-medium ${card.isPositive ? "text-green-500" : "text-red-500"
//                     }`}
//                 >
//                   {card.isPositive ? (
//                     <IoTrendingUp className="mr-1 text-lg" />
//                   ) : (
//                     <IoTrendingDown className="mr-1 text-lg" />
//                   )}
//                   <span className="font-bold">{card.percentage}%</span>
//                   <span className="text-gray-400 ml-2 font-normal">vs yesterday</span>
//                 </div>
//               </div>
//             </div>
//           ))}
//         </div>
//       </div>

//       {/* ==================== TOP FEATURE SLOT ==================== */}
//       <div className="transition-all duration-300">
//         {/* Jo bhi focused hai wo upar show hoga (by default main-chart) */}
//         {renderChart(focusedId, true)}
//       </div>

//       {/* ==================== GRID (2 per row) ==================== */}
//       <ChartGrid columns={2}>
//         {/* Grid mein wo saare charts show honge jo focused nahi hain */}
//         {allChartIds
//           .filter((id) => id !== focusedId && !moreChartIds.includes(id))
//           .map((id) => (
//             <div key={id}>{renderChart(id)}</div>
//           ))}
//       </ChartGrid>

//       {/* ==================== SHOW MORE BUTTON ==================== */}
//       <div className="flex justify-center pt-2">
//         <button
//           type="button"
//           onClick={() => setShowMore(!showMore)}
//           className={`group inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer shadow-xs ${showMore
//               ? "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
//               : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300"
//             }`}
//         >
//           {showMore ? (
//             <FaChevronUp className="text-[10px] transition-transform" />
//           ) : (
//             <FaChevronDown className="text-[10px] transition-transform" />
//           )}
//           <span>{showMore ? "Show Less" : "Show More Charts"}</span>
//           <span className="ml-1 px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-bold group-hover:bg-gray-200 transition-colors">
//             {showMore ? moreChartIds.length : `+${moreChartIds.length}`}
//           </span>
//         </button>
//       </div>

//       {/* ==================== MORE CHARTS ==================== */}
//       {showMore && (
//         <ChartGrid columns={2}>
//           {moreChartIds
//             .filter((id) => id !== focusedId) // focused ho toh grid se hide
//             .map((id) => (
//               <div key={id}>{renderChart(id)}</div>
//             ))}
//         </ChartGrid>
//       )}
//     </div>
//   );
// };

// export default Dashboard;


import { useState, useEffect } from "react";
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
import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

// ✅ Reusable Bar Chart Component
const SimpleBarChart = ({ data, color = "#000000" }: { data: any, color?: string }) => {
  if (!data || data.labels.length === 0) {
    return <div className="flex h-full items-center justify-center text-xs text-gray-400">No data available</div>;
  }

  const options: ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false } },
    plotOptions: {
      bar: { horizontal: true, borderRadius: 4, barHeight: '60%' }
    },
    colors: [color],
    dataLabels: { enabled: false },
    xaxis: {
      categories: data.labels,
      labels: { style: { colors: "#6b7280" }, formatter: (val) => Number(val).toLocaleString() }
    },
    yaxis: {
      labels: { style: { colors: "#4b5563", fontWeight: 500 } }
    },
    grid: { borderColor: "#e5e7eb", strokeDashArray: 4 },
    tooltip: { theme: "light" }
  };

  const series = [{ name: 'Total', data: data.series }];

  return (
    <div className="w-full h-full">
      <ReactApexChart options={options} series={series} type="bar" height="100%" />
    </div>
  );
};


// =====================================================
// Chart IDs
// =====================================================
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
  const [focusedId, setFocusedId] = useState<ChartId>("most-sales-employee"); // Default first chart

  useEffect(() => {
    dispatch(fetchDashboardOverview());
  }, [dispatch]);

  const toggleFocus = (id: ChartId) => {
    setFocusedId((prev) => (prev === id ? "most-sales-employee" : id));
  };

  if (loading || !overview) {
    return <div className="p-10 text-center text-gray-500 font-semibold">Loading Dashboard...</div>;
  }
  if (error) {
    return <div className="p-10 text-center text-red-500 font-semibold">Error: {error}</div>;
  }

  const { stats, charts } = overview;

  // ✅ Stats Cards Data
  const statCards = [
    { title: "Available Stock", value: stats.current_stock.toLocaleString(), percentage: 5.2, isPositive: true },
    { title: "This Month Sales", value: `Rs. ${stats.this_month_sales.toLocaleString()}`, percentage: 8.5, isPositive: true },
    { title: "Current Dues", value: `Rs. ${stats.current_dues.toLocaleString()}`, percentage: 2.4, isPositive: false },
    { title: "Last Day Sale", value: `Rs. ${stats.last_day_sale.toLocaleString()}`, percentage: 1.2, isPositive: true },
    { title: "Total Customers", value: stats.total_customers.toLocaleString(), percentage: 4.0, isPositive: true },
  ];

  // ✅ Chart Renderer
  const renderChart = (id: ChartId, focused = false) => {
    const h = focused ? 480 : 260;
    const chartData = charts[Object.keys(charts).find(key => key === id.replace(/-/g, '_')) as keyof typeof charts];

    const cardProps = {
      "most-sales-employee": { title: "Top Employee (Sales)", icon: <FaMoneyBillWave />, color: "#f97316", accent: "orange" as const },
      "most-debt-employee": { title: "Top Employee (Debt)", icon: <FaExclamationTriangle />, color: "#6b7280", accent: "gray" as const },
      "most-sale-product": { title: "Top Product", icon: <FaBoxOpen />, color: "#3b82f6", accent: "blue" as const },
      "most-sale-brand": { title: "Top Brand", icon: <FaTags />, color: "#4b5563", accent: "dark" as const },
      "most-sale-category": { title: "Top Category", icon: <FaChartLine />, color: "#9ca3af", accent: "light" as const },
      "most-sale-company": { title: "Top Company", icon: <FaBuilding />, color: "#111827", accent: "black" as const },
      "most-customers-employee": { title: "Employee (Customers)", icon: <FaUsers />, color: "#10b981", accent: "green" as const },
      "most-unpaid-customers": { title: "Unpaid Customers", icon: <FaCreditCard />, color: "#a855f7", accent: "purple" as const },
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
        <SimpleBarChart data={chartData} color={cardProps.color} />
      </ChartCard>
    );
  };

  const gridChartIds: ChartId[] = [
    "most-sales-employee",
    "most-debt-employee",
    "most-sale-product",
    "most-sale-brand",
  ];

  const moreChartIds: ChartId[] = [
    "most-sale-category",
    "most-sale-company",
    "most-customers-employee",
    "most-unpaid-customers",
  ];

  return (
    <div className="bg-white/70 rounded-xl p-5 space-y-6">
      {/* ==================== STATS CARDS ==================== */}
      <div>
        <h2 className="text-2xl font-semibold">Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-6">
          {statCards.map((card, index) => (
            <div
              key={index}
              style={{ transform: "translateZ(0)" }}
              className="bg-white rounded-xl shadow-md hover:shadow-lg p-5 w-full transition-transform duration-200 ease-out hover:-translate-y-1 relative overflow-hidden group border border-gray-100 will-change-transform"
            >
              <span className="absolute right-0 top-0 h-full w-1.5 bg-linear-to-b from-teal-400 to-green-400 rounded-r-xl" />
              <span className="absolute bottom-0 left-0 h-1.25 w-full bg-linear-to-r from-teal-400 to-green-400" />
              <div className="relative z-10">
                <h4 className="text-gray-500 text-sm font-medium mb-2">{card.title}</h4>
                <div className="text-2xl font-bold text-gray-800 mb-3">{card.value}</div>
                <div className={`flex items-center text-sm font-medium ${card.isPositive ? "text-green-500" : "text-red-500"}`}>
                  {card.isPositive ? <IoTrendingUp className="mr-1 text-lg" /> : <IoTrendingDown className="mr-1 text-lg" />}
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
        {renderChart(focusedId, true)}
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
          {showMore ? <FaChevronUp className="text-[10px]" /> : <FaChevronDown className="text-[10px]" />}
          <span>{showMore ? "Show Less" : "Show More Charts"}</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-bold">
            {showMore ? moreChartIds.length : `+${moreChartIds.length}`}
          </span>
        </button>
      </div>

      {/* ==================== MORE CHARTS ==================== */}
      {showMore && (
        <ChartGrid columns={2}>
          {moreChartIds
            .filter((id) => id !== focusedId)
            .map((id) => (
              <div key={id}>{renderChart(id)}</div>
            ))}
        </ChartGrid>
      )}
    </div>
  );
};

export default Dashboard;

