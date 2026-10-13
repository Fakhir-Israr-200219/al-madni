import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  fetchAllCreditsWithDetails,
  getCreditByIdWithDetails,
  clearSearchedCredit,
} from "../../app/Slices/creditSlice";
import {
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaEdit,
  FaPlus,
  FaTimes,
  FaUser,
  FaUserTie,
  FaFileInvoiceDollar,
  FaHashtag,
  FaDownload,
} from "react-icons/fa";

interface ColumnVisibility {
  id: boolean;
  customer: boolean;
  employee: boolean;
  invoice: boolean;
  total: boolean;
  balance: boolean;
  paid: boolean;
  createdAt: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  customer: true,
  employee: true,
  invoice: true,
  total: true,
  balance: true,
  paid: true,
  createdAt: true,
  actions: true,
};

// Currency formatter (adjust symbol as needed)
const fmt = (n: number) =>
  new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

// Date formatter (chrono NaiveDateTime -> readable)
const fmtDate = (s: string) => {
  if (!s) return "-";
  const d = new Date(s);
  return isNaN(d.getTime()) ? s : d.toLocaleString();
};

const Credit_List = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Redux States
  const { credits, searchedCreditWithDetails, loading } = useSelector(
    (state: RootState) => state.credit
  );

  // Local States for Granular Filters
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [customerFilter, setCustomerFilter] = useState<string>("");
  const [employeeFilter, setEmployeeFilter] = useState<string>("");
  const [invoiceFilter, setInvoiceFilter] = useState<string>("");
  const [searchId, setSearchId] = useState<string>("");
  const [showColumns, setShowColumns] = useState<boolean>(false);

  // Column Visibility State with localStorage Persistence
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("credit_list_columns");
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
    localStorage.setItem("credit_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    dispatch(fetchAllCreditsWithDetails());
  }, [dispatch]);

  // Reset page helper
  const handleFilterChange = (setter: (val: any) => void, val: any) => {
    setter(val);
    setCurrentPage(1);
  };

  // Search by Credit ID (works for both form submit & button click)
  const handleSearchById = (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    if (!searchId.trim()) return;
    dispatch(getCreditByIdWithDetails(parseInt(searchId.trim())));
    setCurrentPage(1);
  };

  // Filtered Data Logic
  const filteredCredits = useMemo(() => {
    if (searchedCreditWithDetails) return [searchedCreditWithDetails];

    const customerQuery = customerFilter.toLowerCase().trim();
    const employeeQuery = employeeFilter.toLowerCase().trim();
    const invoiceQuery = invoiceFilter.toLowerCase().trim();

    return credits.filter((c) => {
      const matchesCustomer =
        !customerQuery ||
        (c.customer_name && c.customer_name.toLowerCase().includes(customerQuery));

      const matchesEmployee =
        !employeeQuery ||
        (c.employee_name && c.employee_name.toLowerCase().includes(employeeQuery));

      const matchesInvoice =
        !invoiceQuery ||
        (c.invoice_number && c.invoice_number.toLowerCase().includes(invoiceQuery));

      return matchesCustomer && matchesEmployee && matchesInvoice;
    });
  }, [credits, searchedCreditWithDetails, customerFilter, employeeFilter, invoiceFilter]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredCredits.length / perPage) || 1;
  const paginatedCredits = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredCredits.slice(start, start + perPage);
  }, [filteredCredits, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // CSV Exporter
  const handleExportCSV = useCallback(() => {
    if (filteredCredits.length === 0) {
      alert("No data available to export");
      return;
    }

    const headers = [
      "ID",
      "Customer",
      "Employee",
      "Invoice No",
      "Total Invoice Amount",
      "Balance",
      "Paid",
      "Created At",
    ];

    const rows = filteredCredits.map((c) => [
      c.id,
      `"${(c.customer_name || "").replace(/"/g, '""')}"`,
      `"${(c.employee_name || "").replace(/"/g, '""')}"`,
      `"${(c.invoice_number || "").replace(/"/g, '""')}"`,
      c.total_invoice_amount,
      c.balance,
      c.current_paid_amount,
      `"${fmtDate(c.created_at)}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `credits_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredCredits]);

  const resetAllFilters = () => {
    setCustomerFilter("");
    setEmployeeFilter("");
    setInvoiceFilter("");
    setSearchId("");
    setCurrentPage(1);
    if (searchedCreditWithDetails) {
      dispatch(clearSearchedCredit());
    }
  };

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. COMPACT HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
            Credit Directory
          </h1>
          <p className="text-xs text-gray-400">
            Manage customer credits, balances, and associated invoices.
          </p>
        </div>

        <button
          onClick={() => navigate("/credits/create")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Credit
        </button>
      </div>

      {/* 2. MULTI-ROW FILTER CARD */}
      <div className="bg-white rounded-xl p-3 shadow-xs border border-gray-100 space-y-3 w-full">
        {/* ROW 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">
              Customer Name:
            </label>
            <div className="relative w-full">
              <FaUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. Ali Khan"
                value={customerFilter}
                onChange={(e) => handleFilterChange(setCustomerFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {customerFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setCustomerFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">
              Employee Name:
            </label>
            <div className="relative w-full">
              <FaUserTie className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. Bilal"
                value={employeeFilter}
                onChange={(e) => handleFilterChange(setEmployeeFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {employeeFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setEmployeeFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">
              Invoice Number:
            </label>
            <div className="relative w-full">
              <FaFileInvoiceDollar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. INV-2024-001"
                value={invoiceFilter}
                onChange={(e) => handleFilterChange(setInvoiceFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {invoiceFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setInvoiceFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ROW 2 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full pt-1 border-t border-gray-100">
          <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">
              Credit ID:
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

          <div className="hidden md:block"></div>
          <div className="hidden md:block"></div>
        </div>

        {/* ROW 3 */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FaTimes className="text-[10px]" /> Reset All
          </button>

          {searchedCreditWithDetails && (
            <button
              type="button"
              onClick={() => {
                dispatch(clearSearchedCredit());
                setSearchId("");
              }}
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <FaTimes className="text-[10px]" /> Clear Search Result
            </button>
          )}

          <button
            type="button"
            onClick={handleSearchById}
            className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
          >
            Find by ID
          </button>
        </div>
      </div>

      {/* 3. DATA GRID CONTAINER */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden w-full">
        {/* TOP STATUS BAR */}
        <div className="px-4 py-2 bg-gray-50/60 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-gray-800">{paginatedCredits.length}</strong> of{" "}
              <strong className="text-gray-800">{filteredCredits.length}</strong> entries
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
                  <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-44 space-y-1">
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
        <div className="overflow-x-auto w-full">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="bg-gray-50/40 border-b border-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-3 py-2.5 w-[6%]">ID</th>}
                {visibleColumns.customer && <th className="px-3 py-2.5 w-[14%]">Customer</th>}
                {visibleColumns.employee && <th className="px-3 py-2.5 w-[12%]">Employee</th>}
                {visibleColumns.invoice && <th className="px-3 py-2.5 w-[12%]">Invoice</th>}
                {visibleColumns.total && <th className="px-3 py-2.5 w-[11%] text-right">Total</th>}
                {visibleColumns.balance && <th className="px-3 py-2.5 w-[11%] text-right">Balance</th>}
                {visibleColumns.paid && <th className="px-3 py-2.5 w-[11%] text-right">Paid</th>}
                {visibleColumns.createdAt && <th className="px-3 py-2.5 w-[13%]">Created</th>}
                {visibleColumns.actions && <th className="px-3 py-2.5 w-[10%] text-right">Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {paginatedCredits.map((credit) => {
                const isPaid = credit.balance <= 0;
                return (
                  <tr
                    key={credit.id}
                    className="hover:bg-orange-50/20 transition-colors group"
                  >
                    {/* ID */}
                    {visibleColumns.id && (
                      <td className="px-3 py-2.5 font-mono font-semibold text-gray-500">
                        #{credit.id}
                      </td>
                    )}

                    {/* CUSTOMER */}
                    {visibleColumns.customer && (
                      <td className="px-3 py-2.5">
                        {credit.customer_name ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium text-[11px] max-w-full truncate">
                            <FaUser className="text-gray-400 text-[9px] shrink-0" />
                            <span className="truncate">{credit.customer_name}</span>
                          </span>
                        ) : (
                          <span className="text-gray-300 text-[11px] italic">Walk-in</span>
                        )}
                      </td>
                    )}

                    {/* EMPLOYEE */}
                    {visibleColumns.employee && (
                      <td className="px-3 py-2.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium text-[11px] max-w-full truncate">
                          <FaUserTie className="text-blue-400 text-[9px] shrink-0" />
                          <span className="truncate">{credit.employee_name}</span>
                        </span>
                      </td>
                    )}

                    {/* INVOICE */}
                    {visibleColumns.invoice && (
                      <td className="px-3 py-2.5">
                        <span className="inline-flex items-center gap-1 text-gray-700 font-mono text-[11px] truncate">
                          <FaFileInvoiceDollar className="text-gray-400 text-[9px] shrink-0" />
                          <span className="truncate">{credit.invoice_number}</span>
                        </span>
                      </td>
                    )}

                    {/* TOTAL */}
                    {visibleColumns.total && (
                      <td className="px-3 py-2.5 text-right font-semibold text-gray-800">
                        {fmt(credit.total_invoice_amount)}
                      </td>
                    )}

                    {/* BALANCE */}
                    {visibleColumns.balance && (
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`font-bold ${
                            isPaid ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {fmt(credit.balance)}
                        </span>
                      </td>
                    )}

                    {/* PAID */}
                    {visibleColumns.paid && (
                      <td className="px-3 py-2.5 text-right text-emerald-600 font-semibold">
                        {fmt(credit.current_paid_amount)}
                      </td>
                    )}

                    {/* CREATED AT */}
                    {visibleColumns.createdAt && (
                      <td className="px-3 py-2.5 text-gray-500 text-[11px]">
                        {fmtDate(credit.created_at)}
                      </td>
                    )}

                    {/* ACTIONS */}
                    {visibleColumns.actions && (
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => navigate(`/credits/edit/${credit.id}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 text-[11px] font-semibold transition-all cursor-pointer"
                            title="Edit Credit"
                          >
                            <FaEdit className="text-xs" /> Update
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}

              {/* EMPTY STATE */}
              {paginatedCredits.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={Object.values(visibleColumns).filter(Boolean).length}
                    className="text-center py-10 text-gray-400"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-gray-700 text-xs">No credits found</p>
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

export default Credit_List;