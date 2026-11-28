import React, {
    useState,
    useEffect,
    useMemo,
    useCallback,
    useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
    fetchAllInvoices,
    fetchInvoiceById,
    fetchInvoiceWithItems,
    clearSelectedInvoice,
    InvoiceFilterDto,
} from "../../app/Slices/invoiceSlice";
import { fetchAllCustomers } from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice";
import { fetchAllProducts } from "../../app/Slices/productSlice";
import { fetchCompanies } from "../../app/Slices/companySlice";
import { showToast } from "../../app/Slices/toastSlice";
import MultiSelect from "../../components/MultiSelect";
import InvoicePrintable, { PaperSize } from "./InvoicePrintable";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
import { invoke } from "@tauri-apps/api/core";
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
    FaToggleOn,
    FaPrint,
    FaSpinner,
    FaCalendarAlt,
    FaBuilding,
} from "react-icons/fa";

interface ColumnVisibility {
    id: boolean;
    invoice_number: boolean;
    company: boolean;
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
    company: true,
    customer: true,
    employee: true,
    amounts: true,
    payment_method: true,
    status: true,
    created_at: true,
    actions: true,
};

const STATUS_OPTIONS = ["pending", "paid", "partial", "cancelled", "refunded"];

const toNum = (val: unknown): number => {
    const n = typeof val === "string" ? parseFloat(val) : Number(val);
    return Number.isFinite(n) ? n : 0;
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
    const { companies } = useSelector((state: RootState) => state.company);

    // Local States
    const [perPage, setPerPage] = useState<number>(20);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [search, setSearch] = useState<string>("");
    const [searchId, setSearchId] = useState<string>("");
    const [showColumns, setShowColumns] = useState<boolean>(false);
    const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

    // Filter States
    const [filterInvoiceNumber, setFilterInvoiceNumber] = useState<string>("");
    const [filterCompanyIds, setFilterCompanyIds] = useState<number[]>([]);
    const [filterCustomerIds, setFilterCustomerIds] = useState<number[]>([]);
    const [filterEmployeeIds, setFilterEmployeeIds] = useState<number[]>([]);
    const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>("");
    const [filterStatus, setFilterStatus] = useState<string>("");
    const [filterMinGrandTotal, setFilterMinGrandTotal] = useState<string>("");
    const [filterMaxGrandTotal, setFilterMaxGrandTotal] = useState<string>("");
    const [filterDateFrom, setFilterDateFrom] = useState<string>("");
    const [filterDateTo, setFilterDateTo] = useState<string>("");

    // ✅ Print States (Merge System)
    const [batchInvoices, setBatchInvoices] = useState<any[] | null>(null);
    const [showPrintModal, setShowPrintModal] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [printingId, setPrintingId] = useState<number | null>(null);
    const [paperSize, setPaperSize] = useState<PaperSize>("a4");
    const printBatchRef = useRef<HTMLDivElement>(null);

    // Column Visibility
    const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
        const saved = localStorage.getItem("invoice_list_columns");
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error(e);
            }
        }
        return DEFAULT_COLUMNS;
    });

    useEffect(() => {
        localStorage.setItem(
            "invoice_list_columns",
            JSON.stringify(visibleColumns)
        );
    }, [visibleColumns]);

    useEffect(() => {
        dispatch(fetchAllCustomers());
        dispatch(fetchAllEmployees());
        if (companies.length === 0) dispatch(fetchCompanies());
    }, [dispatch, companies.length]);

    /* ---------- ✅ NEW: Print Batch Logic ---------- */
    const handlePrintClick = async (invoiceId: number) => {
        setPrintingId(invoiceId);
        try {
            const batch: any = await invoke("get_print_batch_command", { invoiceId });
            if (products.length === 0) {
                await dispatch(fetchAllProducts()).unwrap();
            }
            setBatchInvoices(batch.invoices);
            setPaperSize(batch.suggested_paper_size || "a4");
            setShowPrintModal(true);
        } catch (err: any) {
            dispatch(
                showToast({
                    type: "error",
                    message: err || "Failed to load print data",
                })
            );
        } finally {
            setPrintingId(null);
        }
    };

    const executeAction = async () => {
        if (!printBatchRef.current) return;
        setIsProcessing(true);

        try {
            const canvas = await html2canvas(printBatchRef.current, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff",
                width: printBatchRef.current.scrollWidth,
                height: printBatchRef.current.scrollHeight,
            });
            const imgData = canvas.toDataURL("image/png");

            let printSuccess = false;

            try {
                await invoke("print_invoice_direct", {
                    payload: {
                        printer_name: null,
                        paper_size: paperSize,
                        pages: [imgData],
                    },
                });
                printSuccess = true;
                dispatch(
                    showToast({ type: "success", message: "Printed successfully!" })
                );
            } catch (printErr) {
                console.warn("Printer not found, saving PDF instead...", printErr);
            }

            if (!printSuccess) {
                const pdf = new jsPDF({
                    orientation: "portrait",
                    unit: "mm",
                    format: paperSize,
                });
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

                const customerName = batchInvoices?.[0]?.customer_name || "Walkin";
                const datePart = new Date(batchInvoices?.[0]?.created_at || new Date())
                    .toISOString()
                    .slice(0, 10);
                const safeName = `${customerName.replace(
                    /[^a-zA-Z0-9]/g,
                    "_"
                )}-${datePart}.pdf`;

                const path = await save({
                    defaultPath: safeName,
                    filters: [{ name: "PDF", extensions: ["pdf"] }],
                });

                if (path) {
                    const bytes = new Uint8Array(pdf.output("arraybuffer"));
                    await writeFile(path, bytes);
                    dispatch(
                        showToast({
                            type: "success",
                            message: `Printer nahi mila. Saved as PDF.`,
                        })
                    );
                }
            }
            setShowPrintModal(false);
        } catch (err: any) {
            console.error("Print/PDF Error:", err);
            dispatch(
                showToast({
                    type: "error",
                    message: "Failed to process. Please try again.",
                })
            );
        } finally {
            setIsProcessing(false);
        }
    };

    /* ---------- Auto-Apply Backend Filters ---------- */
    useEffect(() => {
        const filter: InvoiceFilterDto = {};
        if (search.trim()) filter.search = search.trim();
        if (filterInvoiceNumber.trim())
            filter.invoice_number = filterInvoiceNumber.trim();
        if (filterCompanyIds.length > 0) filter.company_ids = filterCompanyIds;
        if (filterCustomerIds.length > 0) filter.customer_ids = filterCustomerIds;
        if (filterEmployeeIds.length > 0) filter.employee_ids = filterEmployeeIds;
        if (filterStatus) filter.status = filterStatus;
        if (filterMinGrandTotal.trim())
            filter.min_grand_total = parseFloat(filterMinGrandTotal);
        if (filterMaxGrandTotal.trim())
            filter.max_grand_total = parseFloat(filterMaxGrandTotal);
        if (filterDateFrom.trim()) filter.date_from = filterDateFrom.trim();
        if (filterDateTo.trim()) filter.date_to = filterDateTo.trim();
        const hasFilters = Object.keys(filter).length > 0;

        const handle = setTimeout(() => {
            dispatch(fetchAllInvoices(hasFilters ? filter : undefined));
        }, 300);

        return () => clearTimeout(handle);
    }, [
        dispatch,
        search,
        filterInvoiceNumber,
        filterCompanyIds,
        filterCustomerIds,
        filterEmployeeIds,
        filterPaymentMethod,
        filterStatus,
        filterMinGrandTotal,
        filterMaxGrandTotal,
        filterDateFrom,
        filterDateTo,
    ]);

    const resetFilters = useCallback(() => {
        setSearch("");
        setSearchId("");
        setFilterInvoiceNumber("");
        setFilterCompanyIds([]);
        setFilterCustomerIds([]);
        setFilterEmployeeIds([]);
        setFilterPaymentMethod("");
        setFilterStatus("");
        setFilterMinGrandTotal("");
        setFilterMaxGrandTotal("");
        setCurrentPage(1);
        dispatch(clearSelectedInvoice());
        setFilterDateFrom("");
        setFilterDateTo("");
    }, [dispatch]);

    const handleSearchChange = (val: string) => {
        setSearch(val);
        setCurrentPage(1);
    };

    const handleSearchById = (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchId.trim()) return;
        dispatch(fetchInvoiceById(parseInt(searchId.trim())));
        setCurrentPage(1);
    };

    /* ---------- Display Data ---------- */
    const filteredInvoices = useMemo(() => {
        if (selectedInvoice) return [selectedInvoice];
        return invoices;
    }, [invoices, selectedInvoice]);

    const totalPages = Math.ceil(filteredInvoices.length / perPage) || 1;
    const paginatedInvoices = useMemo(() => {
        const start = (currentPage - 1) * perPage;
        return filteredInvoices.slice(start, start + perPage);
    }, [filteredInvoices, currentPage, perPage]);

    const toggleColumn = (key: keyof ColumnVisibility) => {
        setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const activeFilterCount =
        (filterInvoiceNumber ? 1 : 0) +
        filterCompanyIds.length +
        filterCustomerIds.length +
        filterEmployeeIds.length +
        (filterPaymentMethod ? 1 : 0) +
        (filterStatus ? 1 : 0) +
        (filterMinGrandTotal ? 1 : 0) +
        (filterMaxGrandTotal ? 1 : 0) +
        (filterDateFrom ? 1 : 0) +
        (filterDateTo ? 1 : 0);

    const handleExportCSV = useCallback(async () => {
        if (filteredInvoices.length === 0) {
            dispatch(
                showToast({ type: "error", message: "No invoice data available to export." })
            );
            return;
        }

        try {
            const headers = [
                "ID",
                "Invoice Number",
                "Company",
                "Customer",
                "Employee",
                "Total Amount",
                "Discount",
                "Tax",
                "Grand Total",
                "Due",
                "Status",
                "Created At",
            ];
            const rows = filteredInvoices.map((inv) => [
                inv.id,
                `"${inv.invoice_number.replace(/"/g, '""')}"`,
                `"${(inv.company_name || "N/A").replace(/"/g, '""')}"`,
                `"${(inv.customer_name || "Walk-in").replace(/"/g, '""')}"`,
                `"${(inv.employee_name || "N/A").replace(/"/g, '""')}"`,
                toNum(inv.total_amount),
                toNum(inv.discount_amount),
                toNum(inv.tax_amount),
                toNum(inv.grand_total),
                toNum(inv.due_amount),
                inv.status,
                inv.created_at,
            ]);

            const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

            const path = await save({
                defaultPath: `invoices_export_${new Date().toISOString().slice(0, 10)}.csv`,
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
                    message: `${filteredInvoices.length} invoices exported successfully!`,
                })
            );
        } catch (err) {
            console.error("Export failed:", err);
            dispatch(showToast({ type: "error", message: "Export failed. Please try again." }));
        }
    }, [filteredInvoices, dispatch]);

    const statusBadgeClasses = (status: string) => {
        switch (status.toLowerCase()) {
            case "paid":
                return "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50";
            case "pending":
                return "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/50";
            case "partial":
                return "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900/50";
            case "cancelled":
                return "bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/50";
            case "refunded":
                return "bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-900/50";
            default:
                return "bg-gray-100 text-gray-500 border border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
        }
    };

    const inputClass =
        "w-full pl-8 pr-7 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all";

    return (
        <div className="space-y-3 p-1 w-full mx-auto">
            {/* HEADER BAR */}
            <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
                <div>
                    <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
                        Invoices
                    </h1>
                    <p className="text-xs text-text-muted">
                        Manage sales invoices, payments, dues, and customer/employee
                        associations.
                    </p>
                </div>
                <button
                    onClick={() => navigate("/invoices/create")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                    <FaPlus className="text-[10px]" /> Create Invoice
                </button>
            </div>

            {/* FILTER CARD */}
            <div className="bg-card-bg rounded-xl p-3 shadow-xs border border-border-col space-y-3 w-full">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                    <div className="flex flex-col gap-1 w-full">
                        <label className="text-[11px] font-semibold text-text-muted">
                            Search:
                        </label>
                        <div className="relative w-full">
                            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
                            <input
                                type="text"
                                placeholder="Invoice #, Customer, Employee, Company..."
                                value={search}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                className={inputClass}
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => handleSearchChange("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                                >
                                    <FaTimes className="text-[10px]" />
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col gap-1 w-full">
                        <label className="text-[11px] font-semibold text-text-muted">
                            Status:
                        </label>
                        <div className="relative w-full">
                            <FaToggleOn className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs pointer-events-none" />
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer capitalize"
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
                    <form
                        onSubmit={handleSearchById}
                        className="flex flex-col gap-1 w-full"
                    >
                        <label className="text-[11px] font-semibold text-text-muted">
                            Invoice ID:
                        </label>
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
                </div>

                <div className="pt-1 flex justify-center border-t border-border-col">
                    <button
                        type="button"
                        onClick={() => setShowMoreFilters(!showMoreFilters)}
                        className="flex items-center gap-1.5 text-[11px] font-semibold text-text-muted hover:text-orange-600 transition-all cursor-pointer py-1"
                    >
                        {showMoreFilters ? "Less Filters" : "More Filters"}{" "}
                        <FaChevronDown
                            className={`text-[10px] transition-transform ${showMoreFilters ? "rotate-180" : ""
                                }`}
                        />
                    </button>
                </div>

                {showMoreFilters && (
                    <div className="space-y-3 w-full pt-1 border-t border-border-col">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                            <div className="flex flex-col gap-1 w-full">
                                <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
                                    <FaFileInvoiceDollar className="text-text-muted text-[10px]" />{" "}
                                    Invoice Number:
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. INV-0001"
                                    value={filterInvoiceNumber}
                                    onChange={(e) => setFilterInvoiceNumber(e.target.value)}
                                    className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 transition-all"
                                />
                            </div>
                            <div className="flex flex-col gap-1 w-full">
                                <label className="text-[11px] font-semibold text-text-muted">
                                    Grand Total (Min – Max):
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <input
                                        type="number"
                                        placeholder="Min"
                                        value={filterMinGrandTotal}
                                        onChange={(e) => setFilterMinGrandTotal(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 transition-all"
                                    />
                                    <span className="text-text-muted text-xs">–</span>
                                    <input
                                        type="number"
                                        placeholder="Max"
                                        value={filterMaxGrandTotal}
                                        onChange={(e) => setFilterMaxGrandTotal(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 transition-all"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                            <div className="flex flex-col gap-1 w-full">
                                <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
                                    <FaCalendarAlt className="text-text-muted text-[10px]" /> Date
                                    From – Date To:
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <input
                                        type="date"
                                        value={filterDateFrom}
                                        onChange={(e) => setFilterDateFrom(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer"
                                        style={{ colorScheme: "light" }}
                                    />
                                    <span className="text-text-muted text-xs">–</span>
                                    <input
                                        type="date"
                                        value={filterDateTo}
                                        onChange={(e) => setFilterDateTo(e.target.value)}
                                        className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer"
                                        style={{ colorScheme: "light" }}
                                    />
                                </div>
                            </div>
                            <div className="flex flex-col gap-1 w-full">
                                <MultiSelect
                                    label="Company"
                                    icon={<FaBuilding className="text-xs" />}
                                    options={companies.map((c: any) => ({
                                        id: c.id,
                                        name: c.name,
                                    }))}
                                    selected={filterCompanyIds}
                                    onChange={setFilterCompanyIds}
                                    placeholder="All Companies"
                                />
                            </div>
                            <div className="flex flex-col gap-1 w-full">
                                <MultiSelect
                                    label="Customer"
                                    icon={<FaUser className="text-xs" />}
                                    options={customers.map((c: any) => ({
                                        id: c.id,
                                        name: c.name,
                                    }))}
                                    selected={filterCustomerIds}
                                    onChange={setFilterCustomerIds}
                                    placeholder="All Customers"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                            <div className="flex flex-col gap-1 w-full">
                                <MultiSelect
                                    label="Employee"
                                    icon={<FaUserTie className="text-xs" />}
                                    options={employees.map((e: any) => ({
                                        id: e.id,
                                        name: e.name,
                                    }))}
                                    selected={filterEmployeeIds}
                                    onChange={setFilterEmployeeIds}
                                    placeholder="All Employees"
                                />
                            </div>
                            <div className="hidden md:block"></div>
                            <div className="hidden md:block"></div>
                        </div>
                    </div>
                )}

                {activeFilterCount > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border-col">
                        <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                            Active:
                        </span>
                        {filterInvoiceNumber && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-medium dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-900/50">
                                Inv #: {filterInvoiceNumber}{" "}
                                <button
                                    onClick={() => setFilterInvoiceNumber("")}
                                    className="hover:text-orange-900 dark:hover:text-orange-200 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                        {filterStatus && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-medium capitalize dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/50">
                                Status: {filterStatus}{" "}
                                <button
                                    onClick={() => setFilterStatus("")}
                                    className="hover:text-amber-900 dark:hover:text-amber-200 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                        {(filterMinGrandTotal || filterMaxGrandTotal) && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-900/50">
                                Total: {filterMinGrandTotal || "0"} –{" "}
                                {filterMaxGrandTotal || "∞"}{" "}
                                <button
                                    onClick={() => {
                                        setFilterMinGrandTotal("");
                                        setFilterMaxGrandTotal("");
                                    }}
                                    className="hover:text-indigo-900 dark:hover:text-indigo-200 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                        {filterCompanyIds.map((id) => {
                            const comp = companies.find((c: any) => c.id === id);
                            return (
                                <span
                                    key={`comp-${id}`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50"
                                >
                                    Comp: {comp?.name || id}{" "}
                                    <button
                                        onClick={() =>
                                            setFilterCompanyIds((prev) =>
                                                prev.filter((x) => x !== id)
                                            )
                                        }
                                        className="hover:text-emerald-900 dark:hover:text-emerald-200 cursor-pointer"
                                    >
                                        <FaTimes className="text-[8px]" />
                                    </button>
                                </span>
                            );
                        })}
                        {filterCustomerIds.map((id) => {
                            const cust = customers.find((c: any) => c.id === id);
                            return (
                                <span
                                    key={`cust-${id}`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-medium dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900/50"
                                >
                                    Cust: {cust?.name || id}{" "}
                                    <button
                                        onClick={() =>
                                            setFilterCustomerIds((prev) =>
                                                prev.filter((x) => x !== id)
                                            )
                                        }
                                        className="hover:text-blue-900 dark:hover:text-blue-200 cursor-pointer"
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
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-medium dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-900/50"
                                >
                                    Emp: {emp?.name || id}{" "}
                                    <button
                                        onClick={() =>
                                            setFilterEmployeeIds((prev) =>
                                                prev.filter((x) => x !== id)
                                            )
                                        }
                                        className="hover:text-purple-900 dark:hover:text-purple-200 cursor-pointer"
                                    >
                                        <FaTimes className="text-[8px]" />
                                    </button>
                                </span>
                            );
                        })}
                        {filterDateFrom && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-900/50">
                                From: {filterDateFrom}{" "}
                                <button
                                    onClick={() => setFilterDateFrom("")}
                                    className="hover:text-indigo-900 dark:hover:text-indigo-200 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                        {filterDateTo && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-900/50">
                                To: {filterDateTo}{" "}
                                <button
                                    onClick={() => setFilterDateTo("")}
                                    className="hover:text-indigo-900 dark:hover:text-indigo-200 cursor-pointer"
                                >
                                    <FaTimes className="text-[8px]" />
                                </button>
                            </span>
                        )}
                    </div>
                )}

                <div className="pt-2 border-t border-border-col flex items-center justify-end gap-2 w-full">
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-main-bg hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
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
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400"
                        >
                            <FaTimes className="text-[10px]" /> Clear Selection
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleSearchById}
                        className="px-4 py-1.5 bg-gray-900 dark:bg-slate-700 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 dark:hover:bg-slate-600 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
                    >
                        Find by ID
                    </button>
                </div>
            </div>

            {/* DATA GRID */}
            <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden w-full">
                <div className="px-4 py-2 bg-main-bg/50 border-b border-border-col flex items-center justify-between text-xs text-text-muted">
                    <div className="flex items-center gap-2">
                        <span>
                            Showing{" "}
                            <strong className="text-text-main">
                                {paginatedInvoices.length}
                            </strong>{" "}
                            of{" "}
                            <strong className="text-text-main">
                                {filteredInvoices.length}
                            </strong>{" "}
                            entries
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
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
                            title="Export current list to CSV"
                        >
                            <FaDownload className="text-[10px] text-text-muted" /> Export
                        </button>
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
                                    <div className="max-h-64 overflow-y-auto absolute right-0 top-8 z-20 bg-card-bg rounded-xl shadow-lg border border-border-col p-2 w-48 space-y-1">
                                        <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5">
                                            Toggle Columns
                                        </p>
                                        {(
                                            Object.keys(visibleColumns) as (keyof ColumnVisibility)[]
                                        ).map((col) => (
                                            <label
                                                key={col}
                                                className="flex items-center gap-2 px-2 py-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer text-xs text-text-main capitalize"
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
                <div className="overflow-x-auto w-full">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-main-bg/50 border-b border-border-col text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                                {visibleColumns.id && <th className="py-3 px-4 w-16">ID</th>}
                                {visibleColumns.invoice_number && (
                                    <th className="py-3 px-4">Invoice #</th>
                                )}
                                {visibleColumns.company && (
                                    <th className="py-3 px-4">Company</th>
                                )}
                                {visibleColumns.customer && (
                                    <th className="py-3 px-4">Customer</th>
                                )}
                                {visibleColumns.employee && (
                                    <th className="py-3 px-4">Employee</th>
                                )}
                                {visibleColumns.amounts && (
                                    <th className="py-3 px-4">Grand Total / Due</th>
                                )}
                                {visibleColumns.status && <th className="py-3 px-4">Status</th>}
                                {visibleColumns.created_at && (
                                    <th className="py-3 px-4">Created</th>
                                )}
                                {visibleColumns.actions && (
                                    <th className="py-3 px-4 text-right">Actions</th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-col text-xs text-text-main">
                            {paginatedInvoices.length > 0 ? (
                                paginatedInvoices.map((inv) => {
                                    const grandTotal = toNum(inv.grand_total);
                                    const dueAmount = toNum(inv.due_amount);
                                    const hasDue = dueAmount > 0;

                                    return (
                                        <tr
                                            key={inv.id}
                                            className="hover:bg-orange-50/20 dark:hover:bg-slate-700/50 transition-colors"
                                        >
                                            {visibleColumns.id && (
                                                <td className="py-3 px-4 font-semibold text-text-muted">
                                                    #{inv.id}
                                                </td>
                                            )}
                                            {visibleColumns.invoice_number && (
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/50 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                                                            <FaFileInvoiceDollar className="text-xs" />
                                                        </div>
                                                        <p className="font-semibold text-text-main leading-tight font-mono">
                                                            {inv.invoice_number}
                                                        </p>
                                                    </div>
                                                </td>
                                            )}
                                            {visibleColumns.company && (
                                                <td className="py-3 px-4">
                                                    <span className="flex items-center gap-1 text-[11px] font-medium text-text-main">
                                                        <FaBuilding className="text-text-muted text-[10px]" />
                                                        {inv.company_name || "N/A"}
                                                    </span>
                                                </td>
                                            )}
                                            {visibleColumns.customer && (
                                                <td className="py-3 px-4">
                                                    {inv.customer_name || "Walk-in"}
                                                </td>
                                            )}
                                            {visibleColumns.employee && (
                                                <td className="py-3 px-4">
                                                    {inv.employee_name || "—"}
                                                </td>
                                            )}
                                            {visibleColumns.amounts && (
                                                <td className="py-3 px-4 space-y-0.5">
                                                    <p className="font-semibold text-text-main">
                                                        Rs. {grandTotal.toLocaleString()}
                                                    </p>
                                                    <p
                                                        className={`text-[10px] ${hasDue
                                                            ? "text-red-500 dark:text-red-400 font-medium"
                                                            : "text-text-muted"
                                                            }`}
                                                    >
                                                        Due: Rs. {dueAmount.toLocaleString()}
                                                    </p>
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
                                                <td className="py-3 px-4 text-[11px] text-text-muted">
                                                    {new Date(inv.created_at).toLocaleDateString()}
                                                </td>
                                            )}
                                            {visibleColumns.actions && (
                                                <td className="py-3 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() =>
                                                                navigate(`/invoices/view/${inv.id}`)
                                                            }
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 text-blue-600 bg-blue-50 hover:bg-blue-100 hover:border-blue-300 transition-all cursor-pointer text-[11px] font-medium dark:bg-blue-900/20 dark:border-blue-900/50 dark:text-blue-400"
                                                            title="View Invoice"
                                                        >
                                                            <FaFileInvoiceDollar className="text-[10px]" />{" "}
                                                            View
                                                        </button>
                                                        <button
                                                            onClick={() => handlePrintClick(inv.id)}
                                                            disabled={printingId === inv.id}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-col text-text-muted bg-card-bg hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 dark:hover:bg-orange-900/20 dark:hover:border-orange-900/50 dark:hover:text-orange-400 transition-all cursor-pointer text-[11px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title="Print Invoice"
                                                        >
                                                            {printingId === inv.id ? (
                                                                <FaSpinner className="text-[10px] animate-spin" />
                                                            ) : (
                                                                <FaPrint className="text-[10px]" />
                                                            )}
                                                            {printingId === inv.id ? "Loading..." : "Print"}
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                navigate(`/invoices/edit/${inv.id}`)
                                                            }
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-col text-text-muted bg-card-bg hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 dark:hover:bg-orange-900/20 dark:hover:border-orange-900/50 dark:hover:text-orange-400 transition-all cursor-pointer text-[11px] font-medium"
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
                                    <td
                                        colSpan={10}
                                        className="py-8 text-center text-text-muted text-xs"
                                    >
                                        No invoice records found matching your query.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="px-4 py-3 bg-main-bg/30 border-t border-border-col flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-text-muted">
                        <span>Rows per page:</span>
                        <select
                            value={perPage}
                            onChange={(e) => {
                                setPerPage(Number(e.target.value));
                                setCurrentPage(1);
                            }}
                            className="bg-card-bg border border-border-col rounded-lg px-2 py-1 outline-none text-xs text-text-main focus:border-orange-500 cursor-pointer"
                        >
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                        </select>
                    </div>
                    <div className="flex items-center gap-2 text-text-main">
                        <span>
                            Page <strong>{currentPage}</strong> of{" "}
                            <strong>{totalPages}</strong>
                        </span>
                        <div className="flex items-center gap-1">
                            <button
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                className="p-1.5 rounded-lg border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-card-bg cursor-pointer"
                            >
                                <FaChevronLeft className="text-[10px]" />
                            </button>
                            <button
                                disabled={currentPage >= totalPages}
                                onClick={() =>
                                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                                }
                                className="p-1.5 rounded-lg border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-card-bg cursor-pointer"
                            >
                                <FaChevronRight className="text-[10px]" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* ✅ PRINT PREVIEW MODAL */}
            {showPrintModal && batchInvoices && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm print:hidden">
                    <div className="bg-card-bg w-full max-w-5xl rounded-xl shadow-2xl border border-border-col flex flex-col max-h-[90vh]">
                        <div className="px-5 py-3 border-b border-border-col flex justify-between bg-main-bg/50 rounded-t-xl">
                            <h2 className="font-bold text-text-main flex items-center gap-2">
                                <FaPrint className="text-orange-500" /> Print Preview (
                                {batchInvoices.length} Invoices Merged)
                            </h2>
                            <button
                                onClick={() => setShowPrintModal(false)}
                                className="text-text-muted hover:text-red-500"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <div className="px-5 py-3 border-b border-border-col flex justify-center gap-4 bg-card-bg">
                            <span className="text-sm font-semibold text-text-muted mt-1">
                                Paper Size:
                            </span>
                            <div className="flex gap-2 bg-main-bg p-1 rounded-lg border border-border-col">
                                <button
                                    onClick={() => setPaperSize("a4")}
                                    className={`px-6 py-1 rounded-md text-xs font-bold transition-all ${paperSize === "a4"
                                        ? "bg-white dark:bg-slate-700 shadow-sm text-orange-600"
                                        : "text-text-muted"
                                        }`}
                                >
                                    A4
                                </button>
                                <button
                                    onClick={() => setPaperSize("a5")}
                                    className={`px-6 py-1 rounded-md text-xs font-bold transition-all ${paperSize === "a5"
                                        ? "bg-white dark:bg-slate-700 shadow-sm text-orange-600"
                                        : "text-text-muted"
                                        }`}
                                >
                                    A5
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-auto p-6 bg-gray-200 dark:bg-slate-900 flex justify-center">
                            <div className="origin-top transform scale-[0.6] md:scale-[0.8] transition-transform bg-white shadow-xl">
                                <div ref={printBatchRef}>
                                    <InvoicePrintable
                                        invoices={batchInvoices}
                                        products={products}
                                        paperSize={paperSize}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="px-5 py-3 border-t border-border-col flex justify-end gap-3 bg-main-bg/50 rounded-b-xl">
                            <button
                                onClick={() => setShowPrintModal(false)}
                                disabled={isProcessing}
                                className="px-4 py-2 text-xs font-semibold text-text-main border border-border-col rounded-lg hover:bg-gray-100 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={executeAction}
                                disabled={isProcessing}
                                className="px-6 py-2 text-xs font-semibold text-white bg-orange-600 rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-all shadow-md"
                            >
                                {isProcessing ? "Processing..." : "Confirm & Print / Save PDF"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Invoice_List;
