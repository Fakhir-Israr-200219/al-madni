import { IoTrendingUp, IoTrendingDown } from "react-icons/io5";
import SalesOrdersChart from "../components/SalesOrdersChart";
import TopSellingCategoriesChart from "../components/TopSellingCategoriesChart";
import { SuccessToast } from "../components/SuccessToast";
import { ErrorToast } from "../components/ErrorToast";

const Dashboard = () => {
    return (
        <div className="bg-white/70 rounded-xl p-5 space-y-6">
            <SuccessToast message={"lolorooooooo"} onClose={()=>{}} />
            <ErrorToast message={"error"} onClose={()=>{}} />
            {/* OVERVIEW SECTION */}
            <div>
                <h2 className="text-2xl font-semibold">Overview</h2>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-10">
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
                            {/* Right gradient border — static, no transition needed */}
                            <span className="absolute right-0 top-0 h-full w-[6px] bg-gradient-to-b from-teal-400 to-green-400 rounded-r-xl" />

                            {/* Bottom gradient border — static */}
                            <span className="absolute bottom-0 left-0 h-[5px] w-full bg-gradient-to-r from-teal-400 to-green-400" />

                            {/* Content */}
                            <div className="relative z-10">
                                <h4 className="text-gray-500 text-sm font-medium mb-2">
                                    {card.title}
                                </h4>

                                <div className="text-2xl font-bold text-gray-800 mb-3">
                                    {card.value}
                                </div>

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

                                    <span className="text-gray-400 ml-2 font-normal">
                                        vs yesterday
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* CHART SECTION - Sales Orders */}
            <div className="bg-white rounded-xl shadow-lg p-6 relative overflow-hidden border border-gray-100">
                <SalesOrdersChart />
            </div>

            {/* VENDORS PERFORMANCE TABLE */}
            <div className="bg-white rounded-xl shadow-lg p-6 relative overflow-hidden border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Vendors Performance</h3>
                    <button className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-teal-400 to-green-500 text-white text-sm font-medium hover:shadow-lg transition-shadow duration-200">
                        This Year
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-gray-600 border-b border-gray-200">
                                <th className="py-3 font-medium">Profile</th>
                                <th className="py-3 font-medium">Name</th>
                                <th className="py-3 font-medium">Email</th>
                                <th className="py-3 font-medium">Revenue</th>
                                <th className="py-3 font-medium">Total Orders</th>
                                <th className="py-3 font-medium">Success Rate</th>
                                <th className="py-3 font-medium"></th>
                            </tr>
                        </thead>

                        <tbody>
                            {[1, 2, 3, 4, 5].map((i) => (
                                <tr key={i} className="border-b border-gray-100 last:border-none hover:bg-gray-50/50 transition-colors duration-150">
                                    <td className="py-3">
                                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-teal-400 to-green-400 flex items-center justify-center text-white text-xs font-bold">
                                            {String.fromCharCode(64 + i)}
                                        </div>
                                    </td>
                                    <td className="py-3 font-medium">Christine Brooks</td>
                                    <td className="py-3 text-gray-500">info@gmail.com</td>
                                    <td className="py-3 font-semibold">$2,346</td>
                                    <td className="py-3">324 Orders</td>
                                    <td className="py-3">
                                        <span className="px-2 py-1 bg-green-100 text-green-600 rounded-md text-xs font-medium">
                                            98%
                                        </span>
                                    </td>
                                    <td className="py-3">
                                        <button className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-teal-400 to-green-500 text-white text-xs font-medium hover:shadow-md transition-shadow duration-200">
                                            View Profile
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* TOP SELLING CATEGORIES CHART */}
            <div className="bg-white rounded-xl shadow-lg p-6 relative overflow-hidden border border-gray-100">
                <TopSellingCategoriesChart />
            </div>
        </div>
    )
}

export default Dashboard;