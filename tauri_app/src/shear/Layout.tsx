import { useState, useEffect } from "react";
import {
  FaBars,
  FaHome,
  FaTags,
  FaBuilding,
  FaTrademark,
  FaBoxOpen,
  FaUsers,
  FaUserTie,
  FaUserShield,
  FaFileInvoiceDollar,
  FaCreditCard,
} from "react-icons/fa";

import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import logo from "../../src/assets/madd-admin.png";

const menuItems = [
  { label: "Dashboard", icon: FaHome, path: "/" },
  { label: "Company", icon: FaBuilding, path: "/company" },
  { label: "Brand", icon: FaTrademark, path: "/brand" },
  { label: "Products", icon: FaBoxOpen, path: "/products" },
  { label: "Invoice", icon: FaFileInvoiceDollar, path: "/invoices" },
  { label: "Payments", icon: FaCreditCard, path: "/payments" },
  { label: "Categories", icon: FaTags, path: "/categories" },
  { label: "Customers", icon: FaUsers, path: "/customers" },
  { label: "Employees", icon: FaUserTie, path: "/employees" },
  { label: "Roles & Permissions", icon: FaUserShield, path: "/roles" },
];

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const DURATION = "220ms";
const sharedTransition = {
  transitionDuration: DURATION,
  transitionTimingFunction: EASE,
};

const Layout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  // ✅ Derive active menu item from current route (no manual state)
  const currentItem =
    menuItems.find((item) =>
      item.path === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(item.path)
    ) || menuItems[0];

  const active = currentItem.label;

  // ---- ROUTE CHANGE LOADER (NProgress-style bar) ----
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    let growTimer: ReturnType<typeof setInterval>;
    let completeTimeout: ReturnType<typeof setTimeout>;
    let hideTimeout: ReturnType<typeof setTimeout>;

    setShowBar(true);
    setIsLoading(true);
    setProgress(0);

    requestAnimationFrame(() => setProgress(20));

    growTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 50 ? 12 : prev < 75 ? 6 : 2;
        return Math.min(prev + step, 88);
      });
    }, 180);

    completeTimeout = setTimeout(() => {
      clearInterval(growTimer);
      setProgress(100);
      setIsLoading(false);

      hideTimeout = setTimeout(() => {
        setShowBar(false);
        setProgress(0);
      }, 300);
    }, 650);

    return () => {
      clearInterval(growTimer);
      clearTimeout(completeTimeout);
      clearTimeout(hideTimeout);
    };
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex bg-gray-100 relative">
      {/* TOP ROUTE LOADING BAR */}
      {showBar && (
        <div className="fixed top-0 left-0 right-0 z-[9999] h-[3px] bg-transparent pointer-events-none">
          <div
            style={{
              width: `${progress}%`,
              opacity: isLoading ? 1 : 0,
              transitionProperty: "width, opacity",
              transitionDuration: isLoading ? "300ms, 200ms" : "200ms, 300ms",
              transitionTimingFunction: EASE,
              transitionDelay: isLoading ? "0ms, 0ms" : "0ms, 150ms",
              boxShadow:
                "0 0 10px rgba(249, 115, 22, 0.7), 0 0 4px rgba(249, 115, 22, 0.9)",
            }}
            className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500"
          />
        </div>
      )}

      {/* SIDEBAR */}
      <aside
        style={{
          width: collapsed ? "5rem" : "16rem",
          transform: "translateZ(0)",
          transitionProperty: "width",
          ...sharedTransition,
        }}
        className="bg-white flex flex-col overflow-hidden will-change-[width]"
      >
        {/* LOGO */}
        <div className="h-20 flex items-center justify-center shrink-0">
          <img
            src={logo}
            style={{
              transform: "translateZ(0)",
              transitionProperty: "width",
              ...sharedTransition,
            }}
            className={collapsed ? "w-8" : "w-40"}
          />
        </div>

        {/* NAV */}
        <nav
          className={`flex-1 px-4 space-y-2 text-sm ${!collapsed ? "mt-6" : ""
            }`}
        >
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.label;

            return (
              <div key={item.label} className="relative">
                {isActive && (
                  <span className="absolute -left-4 top-3 bottom-3 w-1 rounded-full bg-blue-500" />
                )}

                <Link to={item.path}>
                  <div
                    className={`flex items-center ${collapsed ? "justify-center" : "gap-3 px-6"
                      } py-4 rounded-xl cursor-pointer transition-colors duration-150 ${isActive
                        ? "bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 text-white"
                        : "text-gray-600 hover:bg-gray-100"
                      }`}
                  >
                    <Icon className="text-lg shrink-0" />
                    <span
                      style={{
                        transitionProperty: "opacity, width",
                        ...sharedTransition,
                      }}
                      className={`font-medium whitespace-nowrap overflow-hidden inline-block ${collapsed
                        ? "w-0 opacity-0"
                        : "w-auto opacity-100 ml-3"
                        }`}
                    >
                      {item.label}
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 space-y-6">
        {/* TOP BAR */}
        <div className="h-14 bg-white rounded-xl shadow-sm flex items-center justify-between px-6">
          <div className="flex items-center gap-2 text-gray-700">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-2 rounded-lg hover:bg-gray-100 cursor-pointer"
            >
              <FaBars />
            </button>
            <span className="font-medium">{active}</span>
          </div>

          <div className="flex items-center gap-4 border-2 border-amber-500">
            {/* <button className="px-4 py-1 rounded-lg bg-green-500 text-white text-sm">
              Yearly
            </button> */}
            {/* <div
              onClick={() => navigate("/setting")}
              className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 p-1.5 rounded-lg transition-colors"
            >
              <div className="h-8 w-8 rounded-full bg-blue-200" />
              <span className="text-sm font-medium text-gray-700">Admin Portal</span>
            </div> */}
            <div
              onClick={() => navigate("/setting")}
              className="flex items-center gap-2.5 cursor-pointer hover:bg-gray-100 px-2 py-1.5 rounded-lg transition-all duration-200 group"
              title="Go to Settings"
            >
              {/* Avatar */}
              <div className="relative">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm ring-2 ring-white group-hover:ring-blue-100 transition-all">
                  <span className="text-white font-bold text-xs">AP</span>
                  {/* Ya icon use karna ho toh: <FaUserCircle className="text-white text-xl" /> */}
                </div>
                {/* Online Dot (Optional) */}
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white"></span>
              </div>

              {/* Text */}
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-semibold text-gray-800 group-hover:text-blue-600 transition-colors">
                  Admin Portal
                </span>
                <span className="text-[10px] text-gray-400">Click to manage</span>
              </div>
            </div>
          </div>
        </div>

        <Outlet />
      </main>
    </div>
  );
};

export default Layout;