// import { Children, useState } from "react";
// import {
//   FaBars,
//   FaHome,
//   FaStore,
//   // FaUsers,
//   FaBox,
//   // FaHandshake,
//   // FaExchangeAlt,
//   // FaFileAlt,
//   // FaCogs,
//   // FaGlobe,
//   // FaMoneyBill,
//   // FaTruck,
//   // FaChartBar,
//   // FaBuilding,
//   // FaShoppingBag,
//   // FaProjectDiagram,
//   // FaCog,
//   // FaUndoAlt,
//   // FaBullhorn,
//   // FaCreditCard,
//   FaShoppingCart,
//   FaMagento
// } from "react-icons/fa";

// import { Link, Outlet } from "react-router-dom";
// import logo from "../../public/madd-admin.png";

// const menuItems = [
//   { label: "Dashboard", icon: FaHome, path: "/" },
//   {
//     label: "App", icon: FaMagento, path: "/app",
    
//   },
//   { label: "Order Management", icon: FaShoppingCart, path: "/orderlist" },
//   {
//     label: "Stores",
//     icon: FaStore,
//     path: "/store",
//     children: [
//       { label: "All Subscription", path: "/SubscriptionList" },
//       { label: "Stores list", path: "/storeList" },
//     ],
//   },
//   {
//     label: "Catalog",
//     icon: FaBox,
//     path: "/",
//     children: [
//       { label: "All Inventiries", path: "/InventoryManagementList" },
//       { label: "All Product Bases", path: "/ProductBaseList" },
//       { label: "All Legality Control", path: "/LegalityControlList" },
//       { label: "All Product Sharing", path: "/ProductSharingList" },
//       { label: "All Category", path: "/CategoryList" }
//     ],
//   },
//   // Users Section
// ];


// const Layout = () => {
//   const [collapsed, setCollapsed] = useState(false);
//   const [active, setActive] = useState("Dashboard");
//   const [openMenu, setOpenMenu] = useState<string | null>(null);


//   return (
//     <div className="min-h-screen flex bg-gray-100">
//       {/* SIDEBAR */}
//       <aside
//         className={`${collapsed ? "w-20" : "w-64"
//           } bg-white flex flex-col transition-all duration-300`}
//       >
//         {/* LOGO */}
//         <div className="h-20 flex items-center justify-center">
//           <img
//             src={logo}
//             className={`transition-all duration-300 ${collapsed ? "w-8" : "w-40"
//               }`}
//           />
//         </div>

//         {/* NAV */}
//         <nav
//           className={`flex-1 px-4 space-y-2 text-sm ${!collapsed ? "mt-6" : ""
//             }`}
//         >
//           {/* {menuItems.map((item) => {
//             const Icon = item.icon;
//             const isActive = active === item.label;

//             return (
//               <div key={item.label} className="relative">
//                 {isActive && (
//                   <span className="absolute -left-4 top-3 bottom-3 w-1 rounded-full bg-blue-500" />
//                 )}

//                 <Link to={item.path}>

//                   <div
//                     onClick={() => setActive(item.label)}
//                     className={`flex items-center ${collapsed ? "justify-center" : "gap-3 px-6"
//                       } py-4 rounded-xl cursor-pointer transition-all
//                   ${isActive
//                         ? "bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 text-white shadow-md"
//                         : "text-gray-600 hover:bg-gray-100"
//                       }`}
//                   >
//                     <Icon className="text-lg" />
//                     {!collapsed && (
//                       <span className="font-medium">{item.label}</span>
//                     )}
//                   </div>

//                 </Link>
//               </div>

//             );
//           })} */}


//           {menuItems.map((item) => {
//             const Icon = item.icon;
//             const hasChildren = Array.isArray(item.children) && item.children.length > 0;
//             const isActive = active === item.label;
//             const isOpen = openMenu === item.label;

//             const MenuContent = (
//               <div
//                 onClick={() => {
//                   setActive(item.label);

//                   if (hasChildren) {
//                     setOpenMenu(isOpen ? null : item.label);
//                   } else {
//                     setOpenMenu(null);
//                   }
//                 }}
//                 className={`flex items-center ${collapsed ? "justify-center" : "gap-3 px-6"
//                   } py-4 rounded-xl cursor-pointer transition-all
//                     ${isActive
//                     ? "bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 text-white"
//                     : "text-gray-600 hover:bg-gray-100"
//                   }`}
//               >
//                 <Icon className="text-lg" />
//                 {!collapsed && <span className="font-medium">{item.label}</span>}
//               </div>
//             );

//             return (
//               <div key={item.label} className="relative">
//                 {isActive && (
//                   <span className="absolute -left-4 top-3 bottom-3 w-1 rounded-full bg-blue-500" />
//                 )}

//                 {/* MAIN ITEM */}
//                 {hasChildren ? (
//                   MenuContent
//                 ) : (
//                   <Link to={item.path}>{MenuContent}</Link>
//                 )}

//                 {/* SUB MENU */}
//                 {!collapsed && hasChildren && isOpen && (
//                   <div className="ml-10 mt-2 space-y-1">
//                     {item.children!.map((child) => (
//                       <Link key={child.label} to={child.path}>
//                         <div
//                           onClick={() => setActive(child.label)}
//                           className="py-2 px-4 rounded-lg text-gray-600 hover:bg-gray-100 text-sm"
//                         >
//                           {child.label}
//                         </div>
//                       </Link>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             );
//           })}



//         </nav>
//       </aside>

//       {/* MAIN CONTENT */}
//       <main className="flex-1 p-6 space-y-6">
//         {/* TOP BAR */}
//         <div className="h-14 bg-white rounded-xl shadow-sm flex items-center justify-between px-6">
//           <div className="flex items-center gap-2 text-gray-700">
//             <button
//               onClick={() => setCollapsed(!collapsed)}
//               className="p-2 rounded-lg hover:bg-gray-100"
//             >
//               <FaBars />
//             </button>
//             <span className="font-medium">{active}</span>
//           </div>

//           <div className="flex items-center gap-4">
//             <button className="px-4 py-1 rounded-lg bg-green-500 text-white text-sm">
//               Yearly
//             </button>
//             <div className="flex items-center gap-2">
//               <div className="h-8 w-8 rounded-full bg-blue-200" />
//               <span className="text-sm">Admin Portal</span>
//             </div>
//           </div>
//         </div>

//         <Outlet />
//       </main>
//     </div>
//   );
// };

// export default Layout;
///////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import { useState } from "react";
import {
  FaBars,
  FaHome,
  FaStore,
  FaBox,
  FaShoppingCart,
  FaMagento
} from "react-icons/fa";

import { Link, Outlet } from "react-router-dom";
// import logo from "../../public/madd-admin.png";
import logo from '../../src/assets/madd-admin.png';

const menuItems = [
  { label: "Dashboard", icon: FaHome, path: "/" },
  {
    label: "App", icon: FaMagento, path: "/app",
  },
  { label: "Order Management", icon: FaShoppingCart, path: "/orderlist" },
  {
    label: "Stores",
    icon: FaStore,
    path: "/store",
    children: [
      { label: "All Subscription", path: "/SubscriptionList" },
      { label: "Stores list", path: "/storeList" },
    ],
  },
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

// ONE shared duration/easing for every animating element in the sidebar.
// The earlier "3 steps" feeling came from the sidebar, logo, and label all
// finishing their transitions at different times — this forces them to
// start and end in the exact same frame.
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

  return (
    <div className="min-h-screen flex bg-gray-100">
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
                className={`flex items-center ${
                  collapsed ? "justify-center" : "gap-3 px-6"
                } py-4 rounded-xl cursor-pointer transition-colors duration-150
                    ${
                      isActive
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
                  className={`font-medium whitespace-nowrap overflow-hidden inline-block ${
                    collapsed ? "w-0 opacity-0" : "w-auto opacity-100 ml-3"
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

// import { useState } from "react";
// import {
//   FaBars,
//   FaHome,
//   FaStore,
//   FaBox,
//   FaShoppingCart,
//   FaMagento
// } from "react-icons/fa";
// import { Link, Outlet } from "react-router-dom";
// import logo from "../../public/madd-admin.png";

// const menuItems = [
//   { label: "Dashboard", icon: FaHome, path: "/" },
//   { label: "App", icon: FaMagento, path: "/app" },
//   { label: "Order Management", icon: FaShoppingCart, path: "/orderlist" },
//   {
//     label: "Stores",
//     icon: FaStore,
//     path: "/store",
//     children: [
//       { label: "All Subscription", path: "/SubscriptionList" },
//       { label: "Stores list", path: "/storeList" },
//     ],
//   },
//   {
//     label: "Catalog",
//     icon: FaBox,
//     path: "/",
//     children: [
//       { label: "All Inventiries", path: "/InventoryManagementList" },
//       { label: "All Product Bases", path: "/ProductBaseList" },
//       { label: "All Legality Control", path: "/LegalityControlList" },
//       { label: "All Product Sharing", path: "/ProductSharingList" },
//       { label: "All Category", path: "/CategoryList" }
//     ],
//   },
// ];

// // SMOOTH TRANSITION — ek hi timing sab ke liye
// // const TRANSITION = "all 300ms cubic-bezier(0.4, 0, 0.2, 1)";
// // const TRANSITION = "all 400ms cubic-bezier(0.22, 1, 0.36, 1)";
// const TRANSITION = "all 200ms cubic-bezier(0.4, 0, 0.2, 1)";

// const Layout = () => {
//   const [collapsed, setCollapsed] = useState(false);
//   const [active, setActive] = useState("Dashboard");
//   const [openMenu, setOpenMenu] = useState<string | null>(null);

//   return (
//     <div className="min-h-screen flex bg-gray-100">
//       {/* SIDEBAR */}
//       <aside
//         style={{
//           width: collapsed ? "4.5rem" : "16rem",
//           transition: TRANSITION,
//         }}
//         className="bg-white flex flex-col overflow-hidden shadow-lg relative z-10"
//       >
//         {/* LOGO */}
//         <div 
//           className="h-20 flex items-center justify-center shrink-0 px-4"
//           style={{ transition: TRANSITION }}
//         >
//           <img
//             src={logo}
//             style={{
//               width: collapsed ? "2.5rem" : "10rem",
//               transition: TRANSITION,
//             }}
//             className="object-contain"
//           />
//         </div>

//         {/* NAV */}
//         <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
//           {menuItems.map((item) => {
//             const Icon = item.icon;
//             const hasChildren = Array.isArray(item.children) && item.children.length > 0;
//             const isActive = active === item.label;
//             const isOpen = openMenu === item.label;

//             const MenuContent = (
//               <div
//                 onClick={() => {
//                   setActive(item.label);
//                   if (hasChildren) {
//                     setOpenMenu(isOpen ? null : item.label);
//                   } else {
//                     setOpenMenu(null);
//                   }
//                 }}
//                 style={{ transition: TRANSITION }}
//                 className={`flex items-center ${
//                   collapsed ? "justify-center px-0" : "px-4"
//                 } py-3 rounded-xl cursor-pointer relative
//                   ${
//                     isActive
//                       ? "bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 text-white shadow-md"
//                       : "text-gray-600 hover:bg-gray-100"
//                   }`}
//               >
//                 <Icon className={`text-xl shrink-0 ${collapsed ? "mx-0" : "mr-3"}`} />
//                 <span
//                   style={{
//                     transition: TRANSITION,
//                     opacity: collapsed ? 0 : 1,
//                     width: collapsed ? 0 : "auto",
//                     overflow: "hidden",
//                     whiteSpace: "nowrap",
//                   }}
//                   className="font-medium"
//                 >
//                   {item.label}
//                 </span>
//                 {hasChildren && !collapsed && (
//                   <span
//                     style={{
//                       transition: TRANSITION,
//                       transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
//                     }}
//                     className="ml-auto text-xs"
//                   >
//                     ▼
//                   </span>
//                 )}
//               </div>
//             );

//             return (
//               <div key={item.label} className="relative">
//                 {/* Active Indicator */}
//                 {isActive && (
//                   <span
//                     style={{ transition: TRANSITION }}
//                     className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-500 ${
//                       collapsed ? "hidden" : "block"
//                     }`}
//                   />
//                 )}

//                 {hasChildren ? (
//                   MenuContent
//                 ) : (
//                   <Link to={item.path}>{MenuContent}</Link>
//                 )}

//                 {/* SUB MENU — with smooth expand/collapse */}
//                 {!collapsed && hasChildren && (
//                   <div
//                     style={{
//                       transition: TRANSITION,
//                       maxHeight: isOpen ? "500px" : "0px",
//                       opacity: isOpen ? 1 : 0,
//                       overflow: "hidden",
//                     }}
//                     className="ml-8 mt-1 space-y-1"
//                   >
//                     {item.children!.map((child) => (
//                       <Link key={child.label} to={child.path}>
//                         <div
//                           onClick={() => setActive(child.label)}
//                           style={{ transition: TRANSITION }}
//                           className={`py-2 px-4 rounded-lg text-sm cursor-pointer
//                             ${
//                               active === child.label
//                                 ? "bg-blue-50 text-blue-600 font-medium"
//                                 : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
//                             }
//                           `}
//                         >
//                           {child.label}
//                         </div>
//                       </Link>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             );
//           })}
//         </nav>
//       </aside>

//       {/* MAIN CONTENT */}
//       <main
//         style={{
//           transition: TRANSITION,
//           marginLeft: collapsed ? "0rem" : "0rem",
//         }}
//         className="flex-1 p-6 space-y-6 min-h-screen"
//       >
//         {/* TOP BAR */}
//         <div className="h-14 bg-white rounded-xl shadow-sm flex items-center justify-between px-6">
//           <div className="flex items-center gap-2 text-gray-700">
//             <button
//               onClick={() => setCollapsed(!collapsed)}
//               className="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200 cursor-pointer"
//             >
//               <FaBars />
//             </button>
//             <span className="font-medium">{active}</span>
//           </div>

//           <div className="flex items-center gap-4">
//             <button className="px-4 py-1 rounded-lg bg-green-500 text-white text-sm hover:bg-green-600 transition-colors duration-200">
//               Yearly
//             </button>
//             <div className="flex items-center gap-2">
//               <div className="h-8 w-8 rounded-full bg-blue-200" />
//               <span className="text-sm">Admin Portal</span>
//             </div>
//           </div>
//         </div>

//         <Outlet />
//       </main>
//     </div>
//   );
// };

// export default Layout;
