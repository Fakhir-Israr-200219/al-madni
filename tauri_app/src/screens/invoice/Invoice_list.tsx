import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
    fetchAllInvoices,
    fetchInvoiceById,
    fetchInvoiceWithItems,
    clearSelectedInvoice,
    InvoiceFilterDto,
    InvoiceWithItemsResponseDto,
} from "../../app/Slices/invoiceSlice";
import { fetchAllCustomers } from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice";
import { fetchAllProducts } from "../../app/Slices/productSlice";
import { showToast } from "../../app/Slices/toastSlice";
import MultiSelect from "../../components/MultiSelect";
import InvoicePrintable, { PaperSize } from "./InvoicePrintable";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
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
    FaFileInvoiceDollar,
    FaUser,
    FaUserTie,
    FaMoneyBillWave,
    FaToggleOn,
    FaPrint,
    FaSpinner,
    FaCalendarAlt
} from "react-icons/fa";

interface ColumnVisibility {
    id: boolean;
    invoice_number: boolean;
    customer: boolean;
    employee: boolean;
    amounts: boolean;
    payment_method: boolean;
    status: boolean;
    created_at: boolean;
    actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
    id: true,
    invoice_number: true,
    customer: true,
    employee: true,
    amounts: true,
    payment_method: true,
    status: true,
    created_at: true,
    actions: true,
};

// NOTE: status/payment_method options assumed from common POS conventions.
// Update these to match your actual Rust enums if they differ.
const STATUS_OPTIONS = ["pending", "paid", "partial", "cancelled", "refunded"];
const PAYMENT_METHOD_OPTIONS = ["cash", "card", "bank_transfer", "credit"];

// rust_decimal serializes as a STRING by default (e.g. "1500.00"), not a JS number,
// unless the backend enables the "serde-float" feature. Every numeric DTO field
// (grand_total, due_amount, total_amount, etc.) must be coerced before math/formatting.
const toNum = (val: unknown): number => {
    const n = typeof val === "string" ? parseFloat(val) : Number(val);
    return Number.isFinite(n) ? n : 0;
};

// There is no way for a browser (or Tauri) to inspect what paper is physically
// loaded in a printer's tray. All we can do is pick the size the invoice NEEDS
// and tell the user to load that before they print the saved PDF.
const A5_ITEM_LIMIT = 8;

const sanitizeForFilename = (val: string) =>
    val.trim().replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "Invoice";

const buildInvoiceFileName = (invoice: InvoiceWithItemsResponseDto) => {
    const namePart = sanitizeForFilename(invoice.customer_name || "Walkin");
    const datePart = new Date(invoice.created_at).toISOString().slice(0, 10); // YYYY-MM-DD
    return `${namePart}-${datePart}.pdf`;
};

const Invoice_List: React.FC = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();

    // Redux State
    const { invoices, selectedInvoice, loading } = useSelector(
        (state: RootState) => state.invoice
    );
    const { customers } = useSelector((state: RootState) => state.customer);
    const { employees } = useSelector((state: RootState) => state.employee);
    const { products } = useSelector((state: RootState) => state.product);

    // Local States
    const [perPage, setPerPage] = useState<number>(20);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [search, setSearch] = useState<string>("");
    const [searchId, setSearchId] = useState<string>("");
    const [showColumns, setShowColumns] = useState<boolean>(false);
    const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

    // Filter States (mapped to InvoiceFilterDto)
    const [filterInvoiceNumber, setFilterInvoiceNumber] = useState<string>("");
    const [filterCustomerIds, setFilterCustomerIds] = useState<number[]>([]);
    const [filterEmployeeIds, setFilterEmployeeIds] = useState<number[]>([]);
    const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>("");
    const [filterStatus, setFilterStatus] = useState<string>("");
    const [filterMinGrandTotal, setFilterMinGrandTotal] = useState<string>("");
    const [filterMaxGrandTotal, setFilterMaxGrandTotal] = useState<string>("");
    const [filterDateFrom, setFilterDateFrom] = useState<string>("");
    const [filterDateTo, setFilterDateTo] = useState<string>("");
    // Column Visibility
    const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
        const saved = localStorage.getItem("invoice_list_columns");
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
        localStorage.setItem("invoice_list_columns", JSON.stringify(visibleColumns));
    }, [visibleColumns]);

    // Fetch reference data (customers, employees) once on mount
    useEffect(() => {
        dispatch(fetchAllCustomers());
        dispatch(fetchAllEmployees());
    }, [dispatch]);

    /* ---------- Direct "Print" (save PDF to a location the user picks) ---------- */
    const [printingId, setPrintingId] = useState<number | null>(null);
    const [printJob, setPrintJob] = useState<{ invoice: InvoiceWithItemsResponseDto; paperSize: PaperSize } | null>(
        null
    );
    const printCaptureRef = useRef<HTMLDivElement>(null);

    const handlePrintClick = useCallback(
        async (invoiceId: number) => {
            if (printingId) return; // ignore double-clicks while a job is in progress
            setPrintingId(invoiceId);
            try {
                const full = await dispatch(fetchInvoiceWithItems(invoiceId)).unwrap();
                if (products.length === 0) {
                    await dispatch(fetchAllProducts()).unwrap();
                }
                const paperSize: PaperSize = full.items.length > A5_ITEM_LIMIT ? "a4" : "a5";
                setPrintJob({ invoice: full, paperSize });
            } catch (err: any) {
                dispatch(
                    showToast({ type: "error", message: err?.message || "Could not load invoice for printing." })
                );
                setPrintingId(null);
            }
        },
        [dispatch, printingId, products.length]
    );

    // Once printJob is set, InvoicePrintable renders off-screen — wait a couple of
    // frames for layout/paint, then capture it into a PDF and open the save dialog.
    useEffect(() => {
        if (!printJob) return;
        let cancelled = false;

        (async () => {
            await new Promise<void>((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
            );
            if (cancelled || !printCaptureRef.current) return;

            try {
                const canvas = await html2canvas(printCaptureRef.current, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: "#ffffff",
                    width: printCaptureRef.current.scrollWidth,
                    height: printCaptureRef.current.scrollHeight,
                });

                const imgData = canvas.toDataURL("image/png");
                const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: printJob.paperSize });

                const pdfWidth = pdf.internal.pageSize.getWidth();
                const ratio = pdfWidth / canvas.width;
                const scaledHeight = canvas.height * ratio;

                let heightLeft = scaledHeight;
                let position = 0;
                pdf.addImage(imgData, "PNG", 0, position, pdfWidth, scaledHeight);
                heightLeft -= pdf.internal.pageSize.getHeight();

                while (heightLeft > 0) {
                    position = heightLeft - scaledHeight;
                    pdf.addPage();
                    pdf.addImage(imgData, "PNG", 0, position, pdfWidth, scaledHeight);
                    heightLeft -= pdf.internal.pageSize.getHeight();
                }

                const defaultName = buildInvoiceFileName(printJob.invoice);

                // Native "Save As" dialog — this is what actually asks the user for a location.
                const path = await save({
                    defaultPath: defaultName,
                    filters: [{ name: "PDF", extensions: ["pdf"] }],
                });

                if (path) {
                    const bytes = new Uint8Array(pdf.output("arraybuffer"));
                    await writeFile(path, bytes);
                    dispatch(
                        showToast({
                            type: "success",
                            message: `Saved ${defaultName}. This invoice needs ${printJob.paperSize.toUpperCase()} paper — load that before printing it.`,
                        })
                    );
                }
                // If path is null, the user cancelled the dialog — nothing to do.
            } catch (err) {
                console.error("Failed to generate/save invoice PDF:", err);
                dispatch(showToast({ type: "error", message: "Failed to generate/save invoice PDF." }));
            } finally {
                if (!cancelled) {
                    setPrintJob(null);
                    setPrintingId(null);
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [printJob, dispatch]);

    /* ---------- Auto-Apply Backend Filters (no Apply button, no delay) ---------- */
    useEffect(() => {
        const filter: InvoiceFilterDto = {};
        if (search.trim()) filter.search = search.trim();
        if (filterInvoiceNumber.trim()) filter.invoice_number = filterInvoiceNumber.trim();
        if (filterCustomerIds.length > 0) filter.customer_ids = filterCustomerIds;
        if (filterEmployeeIds.length > 0) filter.employee_ids = filterEmployeeIds;
        if (filterPaymentMethod) filter.payment_method = filterPaymentMethod;
        if (filterStatus) filter.status = filterStatus;
        if (filterMinGrandTotal.trim()) filter.min_grand_total = parseFloat(filterMinGrandTotal);
        if (filterMaxGrandTotal.trim()) filter.max_grand_total = parseFloat(filterMaxGrandTotal);
        if (filterDateFrom.trim()) filter.date_from = filterDateFrom.trim();
        if (filterDateTo.trim()) filter.date_to = filterDateTo.trim();
        const hasFilters = Object.keys(filter).length > 0;

        // Debounce free-text fields slightly so we don't fire a request per keystroke
        const handle = setTimeout(() => {
            dispatch(fetchAllInvoices(hasFilters ? filter : undefined));
        }, 300);

        return () => clearTimeout(handle);
    }, [
        dispatch,
        search,
        filterInvoiceNumber,
        filterCustomerIds,
        filterEmployeeIds,
        filterPaymentMethod,
        filterStatus,
        filterMinGrandTotal,
        filterMaxGrandTotal,
        filterDateFrom,  // ✅ Add this
        filterDateTo,
    ]);

    const resetFilters = useCallback(() => {
        setSearch("");
        setSearchId("");
        setFilterInvoiceNumber("");
        setFilterCustomerIds([]);
        setFilterEmployeeIds([]);
        setFilterPaymentMethod("");
        setFilterStatus("");
        setFilterMinGrandTotal("");
        setFilterMaxGrandTotal("");
        setCurrentPage(1);
        dispatch(clearSelectedInvoice());
        setFilterDateFrom("");  // ✅ Add this
        setFilterDateTo("");
    }, [dispatch]);

    const handleSearchChange = (val: string) => {
        setSearch(val);
        setCurrentPage(1);
    };

    // Find a single invoice by its ID
    const handleSearchById = (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchId.trim()) return;
        dispatch(fetchInvoiceById(parseInt(searchId.trim())));
        setCurrentPage(1);
    };

    /* ---------- Display Data (backend already filters; selectedInvoice pins single row) ---------- */
    const filteredInvoices = useMemo(() => {
        if (selectedInvoice) return [selectedInvoice];
        return invoices;
    }, [invoices, selectedInvoice]);

    // Pagination
    const totalPages = Math.ceil(filteredInvoices.length / perPage) || 1;
    const paginatedInvoices = useMemo(() => {
        const start = (currentPage - 1) * perPage;
        return filteredInvoices.slice(start, start + perPage);
    }, [filteredInvoices, currentPage, perPage]);

    const toggleColumn = (key: keyof ColumnVisibility) => {
        setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    // Active filter chips
    const activeFilterCount =
        (filterInvoiceNumber ? 1 : 0) +
        filterCustomerIds.length +
        filterEmployeeIds.length +
        (filterPaymentMethod ? 1 : 0) +
        (filterStatus ? 1 : 0) +
        (filterMinGrandTotal ? 1 : 0) +
        (filterMaxGrandTotal ? 1 : 0) +
        (filterDateFrom ? 1 : 0) +     // ✅ Add this
        (filterDateTo ? 1 : 0);

    // CSV Exporter
    const handleExportCSV = useCallback(() => {
        if (filteredInvoices.length === 0) {
            alert("No invoice data available to export");
            return;
        }

        const headers = [
            "ID",
            "Invoice Number",
            "Customer",
            "Employee",
            "Total Amount",
            "Discount",
            "Tax",
            "Grand Total",
            "Paid",
            "Due",
            "Payment Method",
            "Status",
            "Created At",
        ];

        const rows = filteredInvoices.map((inv) => [
            inv.id,
            `"${inv.invoice_number.replace(/"/g, '""')}"`,
            `"${(inv.customer_name || "Walk-in").replace(/"/g, '""')}"`,
            `"${(inv.employee_name || "N/A").replace(/"/g, '""')}"`,
            toNum(inv.total_amount),
            toNum(inv.discount_amount),
            toNum(inv.tax_amount),
            toNum(inv.grand_total),
            toNum(inv.paid_amount),
            toNum(inv.due_amount),
            `"${inv.payment_method.replace(/"/g, '""')}"`,
            inv.status,
            inv.created_at,
        ]);

        const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `invoices_export_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, [filteredInvoices]);

    const statusBadgeClasses = (status: string) => {
        switch (status.toLowerCase()) {
            case "paid":
                return "bg-emerald-50 text-emerald-700 border border-emerald-200";
            case "pending":
                return "bg-amber-50 text-amber-700 border border-amber-200";
            case "partial":
                return "bg-blue-50 text-blue-700 border border-blue-200";
            case "cancelled":
                return "bg-red-50 text-red-700 border border-red-200";
            case "refunded":
                return "bg-purple-50 text-purple-700 border border-purple-200";
            default:
                return "bg-gray-100 text-gray-500 border border-gray-200";
        }
    };

    return (
        <div className="space-y-3 p-1 w-full mx-auto">
            {/* 1. COMPACT HEADER BAR */}
            <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
                <div>
                    <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
                        Invoices
                    </h1>
                    <p className="text-xs text-gray-400">
                        Manage sales invoices, payments, dues, and customer/employee associations.
                    </p>
                </div>

                <button
                    onClick={() => navigate("/invoices/create")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                    <FaPlus className="text-[10px]" /> Create Invoice
                </button>
            </div>

            {/* 2. FILTER CARD — Product List Design Pattern */}
            <div className="bg-white rounded-xl p-3 shadow-xs border border-gray-100 space-y-3 w-full">
                {/* ROW 1: Search, Status, Invoice ID — always visible, exactly 3 fields */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                    {/* Field 1: Search */}
                    <div className="flex flex-col gap-1 w-full">
                        <label className="text-[11px] font-semibold text-gray-600">
                            Search:
                        </label>
                        <div className="relative w-full">
                            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                            <input
                                type="text"
                                placeholder="Invoice #, Customer, Employee..."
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

                    {/* Field 2: Status Dropdown */}
                    <div className="flex flex-col gap-1 w-full">
                        <label className="text-[11px] font-semibold text-gray-600">
                            Status:
                        </label>
                        <div className="relative w-full">
                            <FaToggleOn className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none" />
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer capitalize"
                            >
                                <option value="">All Statuses</option>
                                {STATUS_OPTIONS.map((s) => (
                                    <option key={s} value={s} className="capitalize">
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Field 3: Invoice ID (paired with the Find by ID button in the action row) */}
                    <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full">
                        <label className="text-[11px] font-semibold text-gray-600">
                            Invoice ID:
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

                {/* More Filters Toggle Button */}
                <div className="pt-1 flex justify-center border-t border-gray-100">
                    <button
                        type="button"
                        onClick={() => setShowMoreFilters(!showMoreFilters)}
                        className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 hover:text-orange-600 transition-all cursor-pointer py-1"
                    >
                        {showMoreFilters ? "Less Filters" : "More Filters"}
                        <FaChevronDown
                            className={`text-[10px] transition-transform ${showMoreFilters ? "rotate-180" : ""
                                }`}
                        />
                    </button>
                </div>

                {/* ROW 2, 3 & 4 — revealed together by "More Filters" (auto-applies, no Apply button) */}
                {showMoreFilters && (
                    <div className="space-y-3 w-full pt-1 border-t border-gray-100">
                        {/* ROW 2: Invoice Number, Payment Method, Grand Total */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                            {/* Invoice Number */}
                            <div className="flex flex-col gap-1 w-full">
                                <label className="text-[11px] font-semibold text-gray-600 flex items-center gap-1.5">
                                    <FaFileInvoiceDollar className="text-gray-400 text-[10px]" /> Invoice Number:
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. INV-0001"
                                    value={filterInvoiceNumber}
                                    onChange={(e) => setFilterInvoiceNumber(e.target.value)}
                                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
                                />
                            </div>

                            {/* Payment Method */}
                            <div className="flex flex-col gap-1 w-full">
                                <label className="text-[11px] font-semibold text-gray-600 flex items-center gap-1.5">
                                    <FaMoneyBillWave className="text-gray-400 text-[10px]" /> Payment Method:
                                </label>
                                <select
                                    value={filterPaymentMethod}
                                    onChange={(e) => setFilterPaymentMethod(e.target.value)}
                                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer capitalize"
                                >
                                    <option value="">All Methods</option>
                                    {PAYMENT_METHOD_OPTIONS.map((m) => (
                                        <option key={m} value={m} className="capitalize">
                                            {m.replace("_", " ")}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Grand Total (Min – Max) */}
                            <div className="flex flex-col gap-1 w-full">
                                <label className="text-[11px] font-semibold text-gray-600">
                                    Grand Total (Min – Max):
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <input
                                        type="number"
                                        placeholder="Min"
                                        value={filterMinGrandTotal}
                                        onChange={(e) => setFilterMinGrandTotal(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
                                    />
                                    <span className="text-gray-300 text-xs">–</span>
                                    <input
                                        type="number"
                                        placeholder="Max"
                                        value={filterMaxGrandTotal}
                                        onChange={(e) => setFilterMaxGrandTotal(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* ✅ NEW ROW: Date From – Date To, Customer, Employee — ALL IN ONE ROW */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                            {/* Date From – Date To */}
                            <div className="flex flex-col gap-1 w-full">
                                <label className="text-[11px] font-semibold text-gray-600 flex items-center gap-1.5">
                                    <FaCalendarAlt className="text-gray-400 text-[10px]" /> Date From – Date To:
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <input
                                        type="date"
                                        value={filterDateFrom}
                                        onChange={(e) => setFilterDateFrom(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
                                        style={{ colorScheme: 'light' }}
                                    />
                                    <span className="text-gray-300 text-xs">–</span>
                                    <input
                                        type="date"
                                        value={filterDateTo}
                                        onChange={(e) => setFilterDateTo(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
                                        style={{ colorScheme: 'light' }}
                                    />
                                </div>
                            </div>

                            {/* Customer MultiSelect */}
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

                            {/* Employee MultiSelect */}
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
                        </div>
                    </div>
                )}

                {/* Active Filter Chips */}
                {activeFilterCount > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-100">
                        <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                            Active:
                        </span>
                        {filterInvoiceNumber && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-medium">
                                Inv #: {filterInvoiceNumber}
                                <button
                                    onClick={() => setFilterInvoiceNumber("")}
                                    className="hover:text-orange-900 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                        {filterStatus && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-medium capitalize">
                                Status: {filterStatus}
                                <button
                                    onClick={() => setFilterStatus("")}
                                    className="hover:text-amber-900 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                        {filterPaymentMethod && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-medium capitalize">
                                Pay: {filterPaymentMethod.replace("_", " ")}
                                <button
                                    onClick={() => setFilterPaymentMethod("")}
                                    className="hover:text-teal-900 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                        {(filterMinGrandTotal || filterMaxGrandTotal) && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium">
                                Total: {filterMinGrandTotal || "0"} – {filterMaxGrandTotal || "∞"}
                                <button
                                    onClick={() => {
                                        setFilterMinGrandTotal("");
                                        setFilterMaxGrandTotal("");
                                    }}
                                    className="hover:text-indigo-900 cursor-pointer"
                                >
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
                                        onClick={() =>
                                            setFilterCustomerIds((prev) => prev.filter((x) => x !== id))
                                        }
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
                                        onClick={() =>
                                            setFilterEmployeeIds((prev) => prev.filter((x) => x !== id))
                                        }
                                        className="hover:text-purple-900 cursor-pointer"
                                    >
                                        <FaTimes className="text-[8px]" />
                                    </button>
                                </span>
                            );
                        })}
                        {filterDateFrom && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium">
                                From: {filterDateFrom}
                                <button
                                    onClick={() => setFilterDateFrom("")}
                                    className="hover:text-indigo-900 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}

                        {/* ✅ Date To chip */}
                        {filterDateTo && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium">
                                To: {filterDateTo}
                                <button
                                    onClick={() => setFilterDateTo("")}
                                    className="hover:text-indigo-900 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                    </div>

                )}

                {/* Action Buttons Row — no Apply Filters button, filters auto-apply on change */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-end gap-2 w-full">
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                        <FaTimes className="text-[10px]" /> Reset All
                    </button>

                    {selectedInvoice && (
                        <button
                            type="button"
                            onClick={() => {
                                dispatch(clearSelectedInvoice());
                                setSearchId("");
                            }}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            <FaTimes className="text-[10px]" /> Clear Selection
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
                            Showing <strong className="text-gray-800">{paginatedInvoices.length}</strong> of{" "}
                            <strong className="text-gray-800">{filteredInvoices.length}</strong> entries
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

                        {/* Toggle Columns */}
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
                                        className="fixed inset-0 z-10 "
                                        onClick={() => setShowColumns(false)}
                                    />
                                    <div className=" max-h-64 overflow-y-auto absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-48 space-y-1">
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
                                                {col.replace("_", " ")}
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
                                {visibleColumns.amounts && <th className="py-3 px-4">Grand Total / Due</th>}
                                {visibleColumns.payment_method && <th className="py-3 px-4">Payment Method</th>}
                                {visibleColumns.status && <th className="py-3 px-4">Status</th>}
                                {visibleColumns.created_at && <th className="py-3 px-4">Created</th>}
                                {visibleColumns.actions && <th className="py-3 px-4 text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                            {paginatedInvoices.length > 0 ? (
                                paginatedInvoices.map((inv) => {
                                    const grandTotal = toNum(inv.grand_total);
                                    const dueAmount = toNum(inv.due_amount);
                                    const hasDue = dueAmount > 0;

                                    return (
                                        <tr key={inv.id} className="hover:bg-gray-50/80 transition-colors">
                                            {visibleColumns.id && (
                                                <td className="py-3 px-4 font-semibold text-gray-900">#{inv.id}</td>
                                            )}
                                            {visibleColumns.invoice_number && (
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                                                            <FaFileInvoiceDollar className="text-xs" />
                                                        </div>
                                                        <p className="font-semibold text-gray-900 leading-tight font-mono">
                                                            {inv.invoice_number}
                                                        </p>
                                                    </div>
                                                </td>
                                            )}
                                            {visibleColumns.customer && (
                                                <td className="py-3 px-4">{inv.customer_name || "Walk-in"}</td>
                                            )}
                                            {visibleColumns.employee && (
                                                <td className="py-3 px-4">{inv.employee_name || "—"}</td>
                                            )}
                                            {visibleColumns.amounts && (
                                                <td className="py-3 px-4 space-y-0.5">
                                                    <p className="font-semibold text-gray-900">
                                                        Rs. {grandTotal.toLocaleString()}
                                                    </p>
                                                    <p
                                                        className={`text-[10px] ${hasDue ? "text-red-500 font-medium" : "text-gray-400"
                                                            }`}
                                                    >
                                                        Due: Rs. {dueAmount.toLocaleString()}
                                                    </p>
                                                </td>
                                            )}
                                            {visibleColumns.payment_method && (
                                                <td className="py-3 px-4 capitalize">
                                                    {inv.payment_method.replace("_", " ")}
                                                </td>
                                            )}
                                            {visibleColumns.status && (
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium capitalize ${statusBadgeClasses(
                                                            inv.status
                                                        )}`}
                                                    >
                                                        {inv.status}
                                                    </span>
                                                </td>
                                            )}
                                            {visibleColumns.created_at && (
                                                <td className="py-3 px-4 text-[11px] text-gray-500">
                                                    {new Date(inv.created_at).toLocaleDateString()}
                                                </td>
                                            )}
                                            {visibleColumns.actions && (
                                                <td className="py-3 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {/* 1. VIEW INVOICE — Naya component pr le jaye */}
                                                        <button
                                                            onClick={() => navigate(`/invoices/view/${inv.id}`)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 text-blue-600 bg-blue-50 hover:bg-blue-100 hover:border-blue-300 transition-all cursor-pointer text-[11px] font-medium"
                                                            title="View Invoice"
                                                        >
                                                            <FaFileInvoiceDollar className="text-[10px]" /> View
                                                        </button>

                                                        {/* 2. PRINT — generates the PDF right here and asks where to save it,
                                                               no navigation to Invoice_View at all */}
                                                        <button
                                                            onClick={() => handlePrintClick(inv.id)}
                                                            disabled={printingId === inv.id}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-white hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 transition-all cursor-pointer text-[11px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title="Save Invoice as PDF"
                                                        >
                                                            {printingId === inv.id ? (
                                                                <FaSpinner className="text-[10px] animate-spin" />
                                                            ) : (
                                                                <FaPrint className="text-[10px]" />
                                                            )}
                                                            {printingId === inv.id ? "Saving..." : "Print"}
                                                        </button>

                                                        {/* 3. EDIT — Purana wala (update page) */}
                                                        <button
                                                            onClick={() => navigate(`/invoices/edit/${inv.id}`)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-white hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 transition-all cursor-pointer text-[11px] font-medium"
                                                            title="Edit Invoice"
                                                        >
                                                            <FaEdit className="text-[10px]" /> Edit
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={10} className="py-8 text-center text-gray-400 text-xs">
                                        No invoice records found matching your query.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* PAGINATION FOOTER */}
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

            {/* Off-screen render target used only to capture the PDF for the Print button.
                Never visible — pushed far outside the viewport instead of display:none so
                html2canvas can still measure/paint it. */}
            {printJob && (
                <div style={{ position: "fixed", top: 0, left: "-10000px", zIndex: -1 }}>
                    <InvoicePrintable
                        ref={printCaptureRef}
                        invoice={printJob.invoice}
                        products={products}
                        paperSize={printJob.paperSize}
                    />
                </div>
            )}
        </div>
    );
};

export default Invoice_List;