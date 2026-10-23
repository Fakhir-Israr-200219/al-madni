import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  fetchAllPayments,
  deletePayment,
  clearPaymentStatus,
  PaymentFilterDto,
  PaymentResponseDto,
  PAYMENT_METHODS,
} from "../../app/Slices/paymentSlice";
import { fetchAllCustomers } from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice";
import { fetchAllInvoices } from "../../app/Slices/invoiceSlice";
import { showToast } from "../../app/Slices/toastSlice";
import MultiSelect from "../../components/MultiSelect";
import {
  FaSearch,
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaEdit,
  FaTimes,
  FaHashtag,
  FaDownload,
  FaMoneyBillWave,
  FaUser,
  FaUserTie,
  FaFileInvoiceDollar,
  FaCalendarAlt,
  FaTrash,
  FaFilter,
} from "react-icons/fa";

// rust_decimal may serialize as a string — always coerce
const toNum = (val: unknown): number => {
  const n = typeof val === "string" ? parseFloat(val) : Number(val);
  return Number.isFinite(n) ? n : 0;
};

const formatMethod = (m: string) =>
  m ? m.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—";

interface ColumnVisibility {
  id: boolean;
  invoice_number: boolean;
  customer: boolean;
  employee: boolean;
  amount: boolean;
  payment_method: boolean;
  payment_date: boolean;
  note: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  invoice_number: true,
  customer: true,
  employee: true,
  amount: true,
  payment_method: true,
  payment_date: true,
  note: true,
  actions: true,
};

const Payment_List: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Redux
  const { payments, loading } = useSelector(
    (state: RootState) => state.payment
  );
  const { customers } = useSelector((state: RootState) => state.customer);
  const { employees } = useSelector((state: RootState) => state.employee);
  const { invoices } = useSelector((state: RootState) => state.invoice);

  // Local States
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [showColumns, setShowColumns] = useState<boolean>(false);
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

  // Filters
  const [filterInvoiceId, setFilterInvoiceId] = useState<string>("");
  const [filterCustomerIds, setFilterCustomerIds] = useState<number[]>([]);
  const [filterEmployeeIds, setFilterEmployeeIds] = useState<number[]>([]);
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>("");
  const [filterMinAmount, setFilterMinAmount] = useState<string>("");
  const [filterMaxAmount, setFilterMaxAmount] = useState<string>("");
  const [filterDateFrom, setFilterDateFrom] = useState<string>("");
  const [filterDateTo, setFilterDateTo] = useState<string>("");

  // Column Visibility
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("payment_list_columns");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved columns", e);
      }
    }
    return DEFAULT_COLUMNS;
  });

  useEffect(() => {
    localStorage.setItem("payment_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  // Load reference data
  useEffect(() => {
    dispatch(fetchAllCustomers());
    dispatch(fetchAllEmployees());
    dispatch(fetchAllInvoices(undefined));
  }, [dispatch]);

  /* ---------- Auto-Apply Filters (debounced) ---------- */
  useEffect(() => {
    const filter: PaymentFilterDto = {};
    if (search.trim()) filter.search = search.trim();
    if (filterInvoiceId.trim()) filter.invoice_id = parseInt(filterInvoiceId.trim());
    if (filterCustomerIds.length > 0) filter.customer_ids = filterCustomerIds;
    if (filterEmployeeIds.length > 0) filter.employee_ids = filterEmployeeIds;
    if (filterPaymentMethod) filter.payment_method = filterPaymentMethod;
    if (filterMinAmount.trim()) filter.min_amount = parseFloat(filterMinAmount);
    if (filterMaxAmount.trim()) filter.max_amount = parseFloat(filterMaxAmount);
    if (filterDateFrom.trim()) filter.date_from = filterDateFrom.trim();
    if (filterDateTo.trim()) filter.date_to = filterDateTo.trim();

    const hasFilters = Object.keys(filter).length > 0;

    const handle = setTimeout(() => {
      dispatch(fetchAllPayments(hasFilters ? filter : undefined));
    }, 300);

    return () => clearTimeout(handle);
  }, [
    dispatch,
    search,
    filterInvoiceId,
    filterCustomerIds,
    filterEmployeeIds,
    filterPaymentMethod,
    filterMinAmount,
    filterMaxAmount,
    filterDateFrom,
    filterDateTo,
  ]);

  /* ---------- Reset ---------- */
  const resetFilters = useCallback(() => {
    setSearch("");
    setFilterInvoiceId("");
    setFilterCustomerIds([]);
    setFilterEmployeeIds([]);
    setFilterPaymentMethod("");
    setFilterMinAmount("");
    setFilterMaxAmount("");
    setFilterDateFrom("");
    setFilterDateTo("");
    setCurrentPage(1);
    dispatch(clearPaymentStatus());
  }, [dispatch]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  /* ---------- Display Data ---------- */
  const filteredPayments = useMemo(() => payments, [payments]);

  const totalPages = Math.ceil(filteredPayments.length / perPage) || 1;
  const paginatedPayments = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredPayments.slice(start, start + perPage);
  }, [filteredPayments, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Active filters count
  const activeFilterCount =
    (filterInvoiceId ? 1 : 0) +
    filterCustomerIds.length +
    filterEmployeeIds.length +
    (filterPaymentMethod ? 1 : 0) +
    (filterMinAmount ? 1 : 0) +
    (filterMaxAmount ? 1 : 0) +
    (filterDateFrom ? 1 : 0) +
    (filterDateTo ? 1 : 0);

  /* ---------- Delete ---------- */
  const handleDelete = async (p: PaymentResponseDto) => {
    if (!window.confirm(`Delete payment #${p.id} of Rs. ${toNum(p.amount).toLocaleString()}?`)) return;
    try {
      await dispatch(deletePayment({ id: p.id, invoice_id: p.invoice_id })).unwrap();
      dispatch(showToast({ type: "success", message: "Payment deleted successfully." }));
    } catch (err: any) {
      dispatch(showToast({ type: "error", message: err?.message || "Failed to delete payment." }));
    }
  };

  /* ---------- CSV Export ---------- */
  const handleExportCSV = useCallback(() => {
    if (filteredPayments.length === 0) {
      alert("No payment data available to export");
      return;
    }

    const headers = [
      "ID",
      "Invoice #",
      "Customer",
      "Employee",
      "Amount",
      "Method",
      "Payment Date",
      "Note",
    ];

    const rows = filteredPayments.map((p) => [
      p.id,
      `"${(p.invoice_number || "").replace(/"/g, '""')}"`,
      `"${(p.customer_name || "Walk-in").replace(/"/g, '""')}"`,
      `"${(p.employee_name || "N/A").replace(/"/g, '""')}"`,
      toNum(p.amount),
      p.payment_method,
      p.payment_date,
      `"${(p.note || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `payments_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredPayments]);

  const methodBadgeClasses = (method: string) => {
    switch (method.toLowerCase()) {
      case "cash":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "bank":
        return "bg-blue-50 text-blue-700 border border-blue-200";
      case "card":
        return "bg-purple-50 text-purple-700 border border-purple-200";
      case "easypaisa":
        return "bg-green-50 text-green-700 border border-green-200";
      case "jazzcash":
        return "bg-red-50 text-red-700 border border-red-200";
      case "cheque":
        return "bg-amber-50 text-amber-700 border border-amber-200";
      default:
        return "bg-gray-100 text-gray-600 border border-gray-200";
    }
  };

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. HEADER */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
            Payments
          </h1>
          <p className="text-xs text-gray-400">
            Track all invoice payments, instalments, methods, and dates.
          </p>
        </div>

        {/* NOTE: payments are recorded from Invoice edit screen — no standalone "Create Payment" */}
      </div>

      {/* 2. FILTER CARD */}
      <div className="bg-white rounded-xl p-3 shadow-xs border border-gray-100 space-y-3 w-full">
        {/* ROW 1: Search, Method, Invoice ID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          {/* Search */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Search:</label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="Invoice #, Customer, Employee, Note..."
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

          {/* Method */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Method:</label>
            <div className="relative w-full">
              <FaMoneyBillWave className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none" />
              <select
                value={filterPaymentMethod}
                onChange={(e) => setFilterPaymentMethod(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer capitalize"
              >
                <option value="">All Methods</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m} className="capitalize">
                    {formatMethod(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Invoice ID */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Invoice ID:</label>
            <div className="relative w-full">
              <FaHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="number"
                placeholder="e.g. 101"
                value={filterInvoiceId}
                onChange={(e) => setFilterInvoiceId(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
            </div>
          </div>
        </div>

        {/* More Filters Toggle */}
        <div className="pt-1 flex justify-center border-t border-gray-100">
          <button
            type="button"
            onClick={() => setShowMoreFilters(!showMoreFilters)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 hover:text-orange-600 transition-all cursor-pointer py-1"
          >
            {showMoreFilters ? "Less Filters" : "More Filters"}
            <FaChevronDown
              className={`text-[10px] transition-transform ${showMoreFilters ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {/* ROW 2 & 3 — More Filters */}
        {showMoreFilters && (
          <div className="space-y-3 w-full pt-1 border-t border-gray-100">
            {/* ROW 2: Date From–To, Amount Min–Max */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
              {/* Date From – To */}
              <div className="flex flex-col gap-1 w-full md:col-span-2">
                <label className="text-[11px] font-semibold text-gray-600 flex items-center gap-1.5">
                  <FaCalendarAlt className="text-gray-400 text-[10px]" /> Payment Date From – To:
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={filterDateFrom}
                    onChange={(e) => setFilterDateFrom(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
                    style={{ colorScheme: "light" }}
                  />
                  <span className="text-gray-300 text-xs">–</span>
                  <input
                    type="date"
                    value={filterDateTo}
                    onChange={(e) => setFilterDateTo(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
                    style={{ colorScheme: "light" }}
                  />
                </div>
              </div>

              {/* Amount Min – Max */}
              <div className="flex flex-col gap-1 w-full">
                <label className="text-[11px] font-semibold text-gray-600">
                  Amount (Min – Max):
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filterMinAmount}
                    onChange={(e) => setFilterMinAmount(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
                  />
                  <span className="text-gray-300 text-xs">–</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={filterMaxAmount}
                    onChange={(e) => setFilterMaxAmount(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* ROW 3: Customer, Employee */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
              <div className="flex flex-col gap-1 w-full">
                <MultiSelect
                  label="Customer"
                  icon={<FaUser className="text-xs" />}
                  options={customers.map((c: any) => ({ id: c.id, name: c.name }))}
                  selected={filterCustomerIds}
                  onChange={setFilterCustomerIds}
                  placeholder="All Customers"
                />
              </div>

              <div className="flex flex-col gap-1 w-full">
                <MultiSelect
                  label="Employee"
                  icon={<FaUserTie className="text-xs" />}
                  options={employees.map((e: any) => ({ id: e.id, name: e.name }))}
                  selected={filterEmployeeIds}
                  onChange={setFilterEmployeeIds}
                  placeholder="All Employees"
                />
              </div>

              <div className="hidden md:block"></div>
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-100">
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
              Active:
            </span>
            {filterInvoiceId && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-medium">
                Invoice: #{filterInvoiceId}
                <button onClick={() => setFilterInvoiceId("")} className="hover:text-orange-900 cursor-pointer">
                  <FaTimes className="text-[8px]" />
                </button>
              </span>
            )}
            {filterPaymentMethod && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-medium capitalize">
                Method: {formatMethod(filterPaymentMethod)}
                <button onClick={() => setFilterPaymentMethod("")} className="hover:text-teal-900 cursor-pointer">
                  <FaTimes className="text-[8px]" />
                </button>
              </span>
            )}
            {(filterMinAmount || filterMaxAmount) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium">
                Amount: {filterMinAmount || "0"} – {filterMaxAmount || "∞"}
                <button
                  onClick={() => {
                    setFilterMinAmount("");
                    setFilterMaxAmount("");
                  }}
                  className="hover:text-indigo-900 cursor-pointer"
                >
                  <FaTimes className="text-[8px]" />
                </button>
              </span>
            )}
            {filterDateFrom && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium">
                From: {filterDateFrom}
                <button onClick={() => setFilterDateFrom("")} className="hover:text-indigo-900 cursor-pointer">
                  <FaTimes className="text-[8px]" />
                </button>
              </span>
            )}
            {filterDateTo && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium">
                To: {filterDateTo}
                <button onClick={() => setFilterDateTo("")} className="hover:text-indigo-900 cursor-pointer">
                  <FaTimes className="text-[8px]" />
                </button>
              </span>
            )}
            {filterCustomerIds.map((id) => {
              const cust = customers.find((c: any) => c.id === id);
              return (
                <span
                  key={`cust-${id}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-medium"
                >
                  Cust: {cust?.name || id}
                  <button
                    onClick={() => setFilterCustomerIds((prev) => prev.filter((x) => x !== id))}
                    className="hover:text-blue-900 cursor-pointer"
                  >
                    <FaTimes className="text-[8px]" />
                  </button>
                </span>
              );
            })}
            {filterEmployeeIds.map((id) => {
              const emp = employees.find((e: any) => e.id === id);
              return (
                <span
                  key={`emp-${id}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-medium"
                >
                  Emp: {emp?.name || id}
                  <button
                    onClick={() => setFilterEmployeeIds((prev) => prev.filter((x) => x !== id))}
                    className="hover:text-purple-900 cursor-pointer"
                  >
                    <FaTimes className="text-[8px]" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* Actions Row */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FaTimes className="text-[10px]" /> Reset All
          </button>
        </div>
      </div>

      {/* 3. DATA GRID */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden w-full">
        {/* Status Bar */}
        <div className="px-4 py-2 bg-gray-50/60 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-gray-800">{paginatedPayments.length}</strong> of{" "}
              <strong className="text-gray-800">{filteredPayments.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">
                Updating...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export current list to CSV"
            >
              <FaDownload className="text-[10px] text-gray-500" /> Export
            </button>

            {/* Columns */}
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
                  <div className="fixed inset-0 z-10" onClick={() => setShowColumns(false)} />
                  <div className="max-h-64 overflow-y-auto absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-48 space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {(Object.keys(visibleColumns) as (keyof ColumnVisibility)[]).map((col) => (
                      <label
                        key={col}
                        className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded-lg cursor-pointer text-xs text-gray-700 capitalize"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns[col]}
                          onChange={() => toggleColumn(col)}
                          className="w-3.5 h-3.5 accent-orange-600 rounded cursor-pointer"
                        />
                        {col.replace(/_/g, " ")}
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                {visibleColumns.id && <th className="py-3 px-4 w-16">ID</th>}
                {visibleColumns.invoice_number && <th className="py-3 px-4">Invoice #</th>}
                {visibleColumns.customer && <th className="py-3 px-4">Customer</th>}
                {visibleColumns.employee && <th className="py-3 px-4">Employee</th>}
                {visibleColumns.amount && <th className="py-3 px-4">Amount</th>}
                {visibleColumns.payment_method && <th className="py-3 px-4">Method</th>}
                {visibleColumns.payment_date && <th className="py-3 px-4">Date</th>}
                {visibleColumns.note && <th className="py-3 px-4">Note</th>}
                {visibleColumns.actions && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {paginatedPayments.length > 0 ? (
                paginatedPayments.map((p) => {
                  const amount = toNum(p.amount);
                  return (
                    <tr key={p.id} className="hover:bg-gray-50/80 transition-colors">
                      {visibleColumns.id && (
                        <td className="py-3 px-4 font-semibold text-gray-900">#{p.id}</td>
                      )}

                      {visibleColumns.invoice_number && (
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                              <FaFileInvoiceDollar className="text-xs" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 leading-tight font-mono">
                                {p.invoice_number || `#${p.invoice_id}`}
                              </p>
                              <button
                                onClick={() => navigate(`/invoices/edit/${p.invoice_id}`)}
                                className="text-[10px] text-orange-600 hover:underline cursor-pointer"
                              >
                                View Invoice
                              </button>
                            </div>
                          </div>
                        </td>
                      )}

                      {visibleColumns.customer && (
                        <td className="py-3 px-4">{p.customer_name || "Walk-in"}</td>
                      )}

                      {visibleColumns.employee && (
                        <td className="py-3 px-4">{p.employee_name || "—"}</td>
                      )}

                      {visibleColumns.amount && (
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-900">
                            Rs. {amount.toLocaleString()}
                          </p>
                        </td>
                      )}

                      {visibleColumns.payment_method && (
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold capitalize ${methodBadgeClasses(
                              p.payment_method
                            )}`}
                          >
                            {formatMethod(p.payment_method)}
                          </span>
                        </td>
                      )}

                      {visibleColumns.payment_date && (
                        <td className="py-3 px-4 text-[11px] text-gray-600">
                          {new Date(p.payment_date).toLocaleDateString()}
                        </td>
                      )}

                      {visibleColumns.note && (
                        <td className="py-3 px-4 text-[11px] text-gray-500 max-w-[200px] truncate" title={p.note || ""}>
                          {p.note || "—"}
                        </td>
                      )}

                      {visibleColumns.actions && (
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => navigate(`/payments/edit/${p.id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-white hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 transition-all cursor-pointer text-[11px] font-medium"
                              title="Edit Payment"
                            >
                              <FaEdit className="text-[10px]" /> Edit
                            </button>

                            <button
                              onClick={() => handleDelete(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all cursor-pointer text-[11px] font-medium"
                              title="Delete Payment"
                            >
                              <FaTrash className="text-[10px]" /> Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-gray-400 text-xs">
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">💳</div>
                      <p className="font-semibold text-gray-700 text-xs">No payments found</p>
                      <p className="text-[11px]">Payments appear here once you record them from an invoice.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 bg-gray-50/60 border-t border-gray-100 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-gray-500">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-gray-200 rounded-lg px-2 py-1 outline-none text-xs focus:border-orange-500"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-gray-600">
            <span>
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
              >
                <FaChevronLeft className="text-[10px]" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
              >
                <FaChevronRight className="text-[10px]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment_List;