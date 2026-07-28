import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store"; // Store path as per your setup
import {
  fetchAllCustomers,
  deleteCustomer,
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
  FaTrash,
  FaEdit,
  FaPlus,
  FaTimes,
  FaHashtag,
  FaDownload,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaUser,
} from "react-icons/fa";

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

const CustomerList: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();

  // Redux States
  const { customers, loading, error, statusMsg } = useSelector(
    (state: RootState) => state.customer
  );

  // Local States
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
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

  // Handlers
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
    dispatch(fetchAllCustomers({ search: val || null }));
  };

  const handleEdit = useCallback(
    (id: number) => {
      dispatch(fetchCustomerById(id));
    },
    [dispatch]
  );

  const handleDelete = useCallback(
    (id: number) => {
      if (window.confirm("Are you sure you want to delete this customer?")) {
        dispatch(deleteCustomer(id));
      }
    },
    [dispatch]
  );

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
    setSearch("");
    setSearchId("");
    setCurrentPage(1);
    dispatch(fetchAllCustomers(undefined));
  };

  // Filter Logic (Client-side secondary filter for instantaneous UI feedback)
  const filteredCustomers = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return customers;

    return customers.filter(
      (c: any) =>
        c.name?.toLowerCase().includes(query) ||
        (c.phone && c.phone.toLowerCase().includes(query)) ||
        (c.email && c.email.toLowerCase().includes(query)) ||
        (c.city && c.city.toLowerCase().includes(query)) ||
        (c.area && c.area.toLowerCase().includes(query))
    );
  }, [customers, search]);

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
  const handleExportCSV = useCallback(() => {
    if (filteredCustomers.length === 0) {
      alert("No customer data available to export");
      return;
    }

    const headers = [
      "ID",
      "Name",
      "Phone",
      "Email",
      "Area",
      "City",
      "Assigned Employee",
      "Status",
    ];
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
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `customers_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredCustomers]);

  return (
    <div className="space-y-3 p-1 w-full mx-auto font-sans">
      {/* 1. COMPACT HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
            Customer Directory
          </h1>
          <p className="text-xs text-gray-400">
            Manage customer records, contact info, locations, and assignments.
          </p>
        </div>

        <button
          onClick={() => {
            dispatch(clearCustomerStatus());
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Customer
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {statusMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-medium flex items-center justify-between">
          <span>{statusMsg}</span>
          <button
            onClick={() => dispatch(clearCustomerStatus())}
            className="text-emerald-500 hover:text-emerald-700 cursor-pointer"
          >
            <FaTimes className="text-[10px]" />
          </button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => dispatch(clearCustomerStatus())}
            className="text-rose-500 hover:text-rose-700 cursor-pointer"
          >
            <FaTimes className="text-[10px]" />
          </button>
        </div>
      )}

      {/* 2. FILTER CARD */}
      <div className="bg-white rounded-xl p-3 shadow-xs border border-gray-100 space-y-3 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
          {/* Field 1: Search Input */}
          <div className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Search:
            </label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="Name, phone, city..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          {/* Field 2: Direct ID Search */}
          <form onSubmit={handleSearchById} className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Customer ID:
            </label>
            <div className="relative w-full">
              <FaHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="number"
                placeholder="e.g. 101"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
            </div>
          </form>
        </div>

        {/* BOTTOM ACTIONS TOOLBAR */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-gray-400 font-medium hidden sm:inline">
            Quick filter actions
          </span>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <FaTimes className="text-[10px]" /> Reset All
            </button>

            <button
              type="button"
              onClick={handleSearchById}
              className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
            >
              Find by ID
            </button>
          </div>
        </div>
      </div>

      {/* 3. DATA GRID CONTAINER */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden w-full">
        {/* TOP STATUS BAR */}
        <div className="px-4 py-2 bg-gray-50/60 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-gray-800">{paginatedCustomers.length}</strong> of{" "}
              <strong className="text-gray-800">{filteredCustomers.length}</strong> entries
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
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export current list to CSV"
            >
              <FaDownload className="text-[10px] text-gray-500" /> Export
            </button>

            {/* Toggle Columns Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white text-xs font-semibold hover:bg-gray-50 transition-all shadow-2xs cursor-pointer"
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
                  <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-48 space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {Object.keys(visibleColumns).map((col) => (
                      <label
                        key={col}
                        className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-gray-50 text-xs text-gray-700 cursor-pointer capitalize font-medium"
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
              <tr className="bg-gray-50/40 border-b border-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-4 py-2.5">ID</th>}
                {visibleColumns.name && <th className="px-4 py-2.5">Customer Name</th>}
                {visibleColumns.contact && <th className="px-4 py-2.5">Contact Details</th>}
                {visibleColumns.location && <th className="px-4 py-2.5">Location</th>}
                {visibleColumns.employee && <th className="px-4 py-2.5">Assigned Employee</th>}
                {visibleColumns.status && <th className="px-4 py-2.5">Status</th>}
                {visibleColumns.actions && <th className="px-4 py-2.5 text-right">Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {paginatedCustomers.map((customer: CustomerResponseDto) => (
                <tr
                  key={customer.id}
                  className="hover:bg-orange-50/20 transition-colors group"
                >
                  {/* ID */}
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-gray-500">
                      #{customer.id}
                    </td>
                  )}

                  {/* NAME */}
                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-gray-900 text-xs">
                        {customer.name}
                      </div>
                    </td>
                  )}

                  {/* CONTACT */}
                  {visibleColumns.contact && (
                    <td className="px-4 py-2.5">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium text-[11px]">
                          <FaPhoneAlt className="text-gray-400 text-[9px]" />
                          {customer.phone || "Not Provided"}
                        </span>
                        {customer.email && (
                          <div className="flex items-center gap-1 text-[11px] text-gray-400">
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
                      <span className="inline-flex items-center gap-1 text-gray-600 text-xs font-medium">
                        <FaMapMarkerAlt className="text-gray-400 text-[10px]" />
                        {[customer.area, customer.city].filter(Boolean).join(", ") || "N/A"}
                      </span>
                    </td>
                  )}

                  {/* ASSIGNED EMPLOYEE */}
                  {visibleColumns.employee && (
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-gray-500 text-xs">
                        <FaUser className="text-gray-400 text-[9px]" />
                        {customer.employee_name || "Unassigned"}
                      </span>
                    </td>
                  )}

                  {/* STATUS */}
                  {visibleColumns.status && (
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          customer.is_active
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                            : "bg-gray-100 text-gray-500 border border-gray-200"
                        }`}
                      >
                        {customer.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  )}

                  {/* ACTIONS */}
                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEdit(customer.id)}
                          className="p-1.5 rounded text-gray-500 hover:text-orange-600 hover:bg-orange-50 transition-all cursor-pointer"
                          title="Edit Customer"
                        >
                          <FaEdit className="text-xs" />
                        </button>
                        <button
                          onClick={() => handleDelete(customer.id)}
                          className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                          title="Delete Customer"
                        >
                          <FaTrash className="text-xs" />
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
                    className="text-center py-10 text-gray-400"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-gray-700 text-xs">No customers found</p>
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
        <div className="px-4 py-2.5 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2 bg-gray-50/30">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 border border-gray-200 rounded bg-white text-xs text-gray-700 font-medium outline-none focus:border-orange-500 cursor-pointer"
            >
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-gray-500 mr-1">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronLeft className="text-[10px]" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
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