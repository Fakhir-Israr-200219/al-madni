import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store"; // Store path as per your setup
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
import { showToast } from "../../app/Slices/toastSlice";
import {
  fetchAllCustomers,
  fetchCustomerById,
  clearCustomerStatus,
  CustomerResponseDto,
} from "../../app/Slices/customerSlice";
import {
  FaSearch,
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaEdit,
  FaPlus,
  FaTimes,
  FaHashtag,
  FaDownload,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaUser,
  FaToggleOn,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

interface ColumnVisibility {
  id: boolean;
  name: boolean;
  contact: boolean;
  location: boolean;
  employee: boolean;
  status: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  name: true,
  contact: true,
  location: true,
  employee: true,
  status: true,
  actions: true,
};

interface FilterState {
  name: string;
  city: string;
  employee_id: string;
  is_active: string;
}

const CustomerList: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  // Redux States
  const { customers, loading, error } = useSelector(
    (state: RootState) => state.customer
  );

  // Local States for Filters
  const [filters, setFilters] = useState<FilterState>({
    name: "",
    city: "",
    employee_id: "",
    is_active: "",
  });

  // Local States for Table Controls
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchId, setSearchId] = useState<string>("");
  const [showColumns, setShowColumns] = useState<boolean>(false);

  // Column Visibility State with localStorage Persistence
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("customer_list_columns");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved columns", e);
      }
    }
    return DEFAULT_COLUMNS;
  });

  // Save Column Visibility to localStorage
  useEffect(() => {
    localStorage.setItem("customer_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  // Initial Fetch
  useEffect(() => {
    dispatch(fetchAllCustomers(undefined));
  }, [dispatch]);

  // Extract unique employees for the Assigned Employee dropdown filter
  const uniqueEmployees = useMemo(() => {
    const map = new Map<string, string>();
    customers.forEach((c: any) => {
      if (c.employee_id && c.employee_name) {
        map.set(String(c.employee_id), c.employee_name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [customers]);

  // Handle individual filter changes
  const handleFilterChange = (field: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setCurrentPage(1);
  };

  const handleSearchById = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    const id = parseInt(searchId.trim());
    if (!isNaN(id)) {
      dispatch(fetchCustomerById(id));
      setCurrentPage(1);
    }
  };

  const handleResetFilters = () => {
    setFilters({
      name: "",
      city: "",
      employee_id: "",
      is_active: "",
    });
    setSearchId("");
    setCurrentPage(1);
    dispatch(fetchAllCustomers(undefined));
  };

  // Client-side Filter Logic across the 4 specified fields
  const filteredCustomers = useMemo(() => {
    return customers.filter((c: any) => {
      if (
        filters.name.trim() &&
        !c.name?.toLowerCase().includes(filters.name.toLowerCase().trim())
      ) {
        return false;
      }
      if (
        filters.city.trim() &&
        !c.city?.toLowerCase().includes(filters.city.toLowerCase().trim())
      ) {
        return false;
      }
      if (
        filters.employee_id &&
        String(c.employee_id) !== String(filters.employee_id)
      ) {
        return false;
      }
      if (filters.is_active !== "") {
        const isActiveBool = filters.is_active === "true";
        if (Boolean(c.is_active) !== isActiveBool) {
          return false;
        }
      }
      return true;
    });
  }, [customers, filters]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredCustomers.length / perPage) || 1;
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredCustomers.slice(start, start + perPage);
  }, [filteredCustomers, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Export CSV Handler
  const handleExportCSV = useCallback(async () => {
    if (filteredCustomers.length === 0) {
      dispatch(
        showToast({ type: "error", message: "No customer data available to export." })
      );
      return;
    }

    try {
      const headers = ["ID", "Name", "Phone", "Email", "Area", "City", "Assigned Employee", "Status"];
      const rows = filteredCustomers.map((c: any) => [
        c.id,
        `"${(c.name || "").replace(/"/g, '""')}"`,
        `"${(c.phone || "N/A").replace(/"/g, '""')}"`,
        `"${(c.email || "N/A").replace(/"/g, '""')}"`,
        `"${(c.area || "N/A").replace(/"/g, '""')}"`,
        `"${(c.city || "N/A").replace(/"/g, '""')}"`,
        `"${(c.employee_name || "Unassigned").replace(/"/g, '""')}"`,
        c.is_active ? "Active" : "Inactive",
      ]);

      const csvContent = [headers.join(","), ...rows.map((r: any) => r.join(","))].join("\n");

      const path = await save({
        defaultPath: `customers_export_${new Date().toISOString().slice(0, 10)}.csv`,
        filters: [{ name: "CSV", extensions: ["csv"] }],
      });

      // User ne dialog cancel kar diya
      if (!path) return;

      // BOM add kiya taake Excel mein Urdu/special characters sahi dikhein
      const bytes = new TextEncoder().encode("\uFEFF" + csvContent);
      await writeFile(path, bytes);

      dispatch(
        showToast({
          type: "success",
          message: `${filteredCustomers.length} customers exported successfully!`,
        })
      );
    } catch (err) {
      console.error("Export failed:", err);
      dispatch(showToast({ type: "error", message: "Export failed. Please try again." }));
    }
  }, [filteredCustomers, dispatch]);

  // ✅ Theme Input Class
  const inputClass = "w-full pl-8 pr-7 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all";

  return (
    <div className="space-y-3 p-1 w-full mx-auto font-sans">
      {/* 1. COMPACT HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
            Customer Directory
          </h1>
          <p className="text-xs text-text-muted">
            Manage customer records, contact info, locations, and assignments.
          </p>
        </div>

        <button
          onClick={() => {
            navigate("/customers/create");
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Customer
        </button>
      </div>

      {/* ERROR BANNER ONLY */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium flex items-center justify-between dark:bg-rose-900/20 dark:border-rose-900/50 dark:text-rose-400">
          <span>{error}</span>
          <button
            onClick={() => dispatch(clearCustomerStatus())}
            className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 cursor-pointer"
          >
            <FaTimes className="text-[10px]" />
          </button>
        </div>
      )}

      {/* 2. FILTER CARD */}
      <div className="bg-card-bg rounded-xl p-3 shadow-xs border border-border-col space-y-3 w-full">
        {/* ROW 1: Main Customer Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          {/* Field 1: Customer Name */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Customer Name:</label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="Search by name..."
                value={filters.name}
                onChange={(e) => handleFilterChange("name", e.target.value)}
                className={inputClass}
              />
              {filters.name && (
                <button
                  type="button"
                  onClick={() => handleFilterChange("name", "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          {/* Field 2: City */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">City:</label>
            <div className="relative w-full">
              <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="Filter by city..."
                value={filters.city}
                onChange={(e) => handleFilterChange("city", e.target.value)}
                className={inputClass}
              />
              {filters.city && (
                <button
                  type="button"
                  onClick={() => handleFilterChange("city", "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          {/* Field 3: Assigned Employee */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Assigned Employee:</label>
            <div className="relative w-full">
              <FaUser className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs pointer-events-none" />
              <select
                value={filters.employee_id}
                onChange={(e) => handleFilterChange("employee_id", e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer"
              >
                <option value="">All Employees</option>
                {uniqueEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ROW 2: Status & Direct ID Search */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full pt-1 border-t border-border-col">
          {/* Field 4: Status */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Status Filter:</label>
            <div className="relative w-full">
              <FaToggleOn className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs pointer-events-none" />
              <select
                value={filters.is_active}
                onChange={(e) => handleFilterChange("is_active", e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>
          </div>

          {/* Field 5: Customer ID */}
          <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Customer ID:</label>
            <div className="relative w-full">
              <FaHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="number"
                placeholder="e.g. 101"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className={inputClass}
              />
            </div>
          </form>

          <div className="hidden md:block"></div>
        </div>

        {/* ROW 3: Action Buttons */}
        <div className="pt-2 border-t border-border-col flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-main-bg hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FaTimes className="text-[10px]" /> Reset Filters
          </button>

          <button
            type="button"
            onClick={handleSearchById}
            className="px-4 py-1.5 bg-gray-900 dark:bg-slate-700 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 dark:hover:bg-slate-600 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
          >
            Find by ID
          </button>
        </div>
      </div>

      {/* 3. DATA GRID CONTAINER */}
      <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden w-full">
        {/* TOP STATUS BAR */}
        <div className="px-4 py-2 bg-main-bg/50 border-b border-border-col flex items-center justify-between text-xs text-text-muted">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-text-main">{paginatedCustomers.length}</strong> of{" "}
              <strong className="text-text-main">{filteredCustomers.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">
                Updating...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export current list to CSV"
            >
              <FaDownload className="text-[10px] text-text-muted" /> Export
            </button>

            {/* Toggle Columns Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg text-xs font-semibold hover:bg-gray-100 dark:hover:bg-slate-700 transition-all shadow-2xs cursor-pointer"
              >
                <FaColumns className="text-[10px]" /> Columns{" "}
                <FaChevronDown className="text-[8px] opacity-60" />
              </button>

              {showColumns && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowColumns(false)}
                  />
                  <div className="absolute right-0 top-8 z-20 bg-card-bg rounded-xl shadow-lg border border-border-col p-2 w-48 space-y-1">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {Object.keys(visibleColumns).map((col) => (
                      <label
                        key={col}
                        className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs text-text-main cursor-pointer capitalize font-medium"
                      >
                        {col}
                        <input
                          type="checkbox"
                          checked={visibleColumns[col as keyof ColumnVisibility]}
                          onChange={() => toggleColumn(col as keyof ColumnVisibility)}
                          className="w-3.5 h-3.5 rounded accent-orange-600 cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* GRID TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-main-bg/50 border-b border-border-col text-text-muted text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-4 py-2.5">ID</th>}
                {visibleColumns.name && <th className="px-4 py-2.5">Customer Name</th>}
                {visibleColumns.contact && <th className="px-4 py-2.5">Contact Details</th>}
                {visibleColumns.location && <th className="px-4 py-2.5">Location</th>}
                {visibleColumns.employee && <th className="px-4 py-2.5">Assigned Employee</th>}
                {visibleColumns.status && <th className="px-4 py-2.5">Status</th>}
                {visibleColumns.actions && <th className="px-4 py-2.5 text-right">Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-border-col text-xs text-text-main">
              {paginatedCustomers.map((customer: CustomerResponseDto) => (
                <tr
                  key={customer.id}
                  className="hover:bg-orange-50/20 dark:hover:bg-slate-700/50 transition-colors group"
                >
                  {/* ID */}
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-text-muted">
                      #{customer.id}
                    </td>
                  )}

                  {/* NAME */}
                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-text-main text-xs">
                        {customer.name}
                      </div>
                    </td>
                  )}

                  {/* CONTACT */}
                  {visibleColumns.contact && (
                    <td className="px-4 py-2.5">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-main-bg border border-border-col text-text-main font-medium text-[11px]">
                          <FaPhoneAlt className="text-text-muted text-[9px]" />
                          {customer.phone || "Not Provided"}
                        </span>
                        {customer.email && (
                          <div className="flex items-center gap-1 text-[11px] text-text-muted">
                            <FaEnvelope className="text-[9px]" />
                            {customer.email}
                          </div>
                        )}
                      </div>
                    </td>
                  )}

                  {/* LOCATION */}
                  {visibleColumns.location && (
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-text-main text-xs font-medium">
                        <FaMapMarkerAlt className="text-text-muted text-[10px]" />
                        {[customer.area, customer.city].filter(Boolean).join(", ") || "N/A"}
                      </span>
                    </td>
                  )}

                  {/* ASSIGNED EMPLOYEE */}
                  {visibleColumns.employee && (
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-text-muted text-xs">
                        <FaUser className="text-text-muted text-[9px]" />
                        {customer.employee_name || "Unassigned"}
                      </span>
                    </td>
                  )}

                  {/* STATUS */}
                  {visibleColumns.status && (
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${customer.is_active
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50"
                          : "bg-gray-100 text-gray-500 border border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                          }`}
                      >
                        {customer.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  )}

                  {/* ACTIONS */}
                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => navigate(`/customers/edit/${customer.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 text-[11px] font-semibold transition-all cursor-pointer dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/40"
                        >
                          <FaEdit className="text-xs" /> Update
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {/* EMPTY STATE */}
              {paginatedCustomers.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={Object.values(visibleColumns).filter(Boolean).length}
                    className="text-center py-10 text-text-muted"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-text-main text-xs">No customers found</p>
                      <p className="text-[11px]">
                        Try adjusting your search terms or clearing current filters.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 4. FOOTER & PAGINATION */}
        <div className="px-4 py-2.5 border-t border-border-col flex items-center justify-between flex-wrap gap-2 bg-main-bg/30">
          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 border border-border-col rounded bg-card-bg text-xs text-text-main font-medium outline-none focus:border-orange-500 cursor-pointer"
            >
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-text-muted mr-1">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-text-main disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronLeft className="text-[10px]" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-text-main disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronRight className="text-[10px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerList;