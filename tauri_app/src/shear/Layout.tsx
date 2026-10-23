import { useState, useEffect } from "react";
import {
  FaBars,
  FaHome,
  FaBox,
  FaTags,
  FaBuilding,
  FaTrademark,
  FaBoxOpen,
  FaUsers,
  FaUserTie,
  FaUserShield,
  FaFileInvoiceDollar 
} from "react-icons/fa";

import { Link, Outlet, useLocation } from "react-router-dom";
import logo from '../../src/assets/madd-admin.png';

const menuItems = [
{ label: "Dashboard", icon: FaHome, path: "/" },
  { label: "Company", icon: FaBuilding, path: "/company" },
  { label: "Brand", icon: FaTrademark, path: "/brand" },
  { label: "Products", icon: FaBoxOpen, path: "/products" },
  { label: "Invoice", icon: FaFileInvoiceDollar , path: "/invoices" },
  { label: "Categories", icon: FaTags, path: "/categories" },
  { label: "Customers", icon: FaUsers, path: "/customers" },
  { label: "Employees", icon: FaUserTie, path: "/employees" },
  { label: "Roles & Permissions", icon: FaUserShield, path: "/roles" },
  { label: "Credits", icon: FaFileInvoiceDollar, path: "/credits" },
  { label: "Payments", icon: FaFileInvoiceDollar, path: "/payments" },
  
  {
    label: "Catalog",
    icon: FaBox,
    path: "/",
    children: [
      { label: "All Inventiries", path: "/InventoryManagementList" },
      { label: "All Product Bases", path: "/ProductBaseList" },
      { label: "All Legality Control", path: "/LegalityControlList" },
      { label: "All Product Sharing", path: "/ProductSharingList" },
      { label: "All Category", path: "/CategoryList" }
    ],
  },
];

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const DURATION = "220ms";
const sharedTransition = {
  transitionDuration: DURATION,
  transitionTimingFunction: EASE,
};

const Layout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState("Dashboard");
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // ROUTE CHANGE LOADER LOGIC (NProgress-style animated bar)
  const location = useLocation();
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

    // Kick off on next frame so the 0% -> growth transition is visible
    requestAnimationFrame(() => setProgress(20));

    // Keep inching forward, slowing down as it approaches ~88%
    // (never quite reaches 100% until the route is "done")
    growTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 50 ? 12 : prev < 75 ? 6 : 2;
        return Math.min(prev + step, 88);
      });
    }, 180);

    // Simulate route completion, then snap to 100% and fade out
    completeTimeout = setTimeout(() => {
      clearInterval(growTimer);
      setProgress(100);
      setIsLoading(false);

      hideTimeout = setTimeout(() => {
        setShowBar(false);
        setProgress(0);
      }, 300); // matches fade-out duration below
    }, 650);

    return () => {
      clearInterval(growTimer);
      clearTimeout(completeTimeout);
      clearTimeout(hideTimeout);
    };
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex bg-gray-100 relative">
      {/* TOP ROUTE LOADING BAR (NProgress-style) */}
      {showBar && (
        <div className="fixed top-0 left-0 right-0 z-[9999] h-[3px] bg-transparent pointer-events-none">
          <div
            style={{
              width: `${progress}%`,
              opacity: isLoading ? 1 : 0,
              transitionProperty: "width, opacity",
              transitionDuration: isLoading ? "300ms, 200ms" : "200ms, 300ms",
              transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              transitionDelay: isLoading ? "0ms, 0ms" : "0ms, 150ms",
              boxShadow: "0 0 10px rgba(249, 115, 22, 0.7), 0 0 4px rgba(249, 115, 22, 0.9)",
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
          className={`flex-1 px-4 space-y-2 text-sm ${!collapsed ? "mt-6" : ""}`}
        >
          {menuItems.map((item) => {
            const Icon = item.icon;
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            const isActive = active === item.label;
            const isOpen = openMenu === item.label;

            const MenuContent = (
              <div
                onClick={() => {
                  setActive(item.label);

                  if (hasChildren) {
                    setOpenMenu(isOpen ? null : item.label);
                  } else {
                    setOpenMenu(null);
                  }
                }}
                className={`flex items-center ${collapsed ? "justify-center" : "gap-3 px-6"
                  } py-4 rounded-xl cursor-pointer transition-colors duration-150
                    ${isActive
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
                  className={`font-medium whitespace-nowrap overflow-hidden inline-block ${collapsed ? "w-0 opacity-0" : "w-auto opacity-100 ml-3"
                    }`}
                >
                  {item.label}
                </span>
              </div>
            );

            return (
              <div key={item.label} className="relative">
                {isActive && (
                  <span className="absolute -left-4 top-3 bottom-3 w-1 rounded-full bg-blue-500" />
                )}

                {/* MAIN ITEM */}
                {hasChildren ? (
                  MenuContent
                ) : (
                  <Link to={item.path}>{MenuContent}</Link>
                )}

                {/* SUB MENU */}
                {!collapsed && hasChildren && isOpen && (
                  <div className="ml-10 mt-2 space-y-1">
                    {item.children!.map((child) => (
                      <Link key={child.label} to={child.path}>
                        <div
                          onClick={() => setActive(child.label)}
                          className="py-2 px-4 rounded-lg text-gray-600 hover:bg-gray-100 text-sm transition-colors duration-150"
                        >
                          {child.label}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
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

          <div className="flex items-center gap-4">
            <button className="px-4 py-1 rounded-lg bg-green-500 text-white text-sm">
              Yearly
            </button>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-blue-200" />
              <span className="text-sm">Admin Portal</span>
            </div>
          </div>
        </div>

        <Outlet />
      </main>
    </div>
  );
};

export default Layout;