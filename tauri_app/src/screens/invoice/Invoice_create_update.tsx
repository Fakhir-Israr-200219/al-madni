import React, { useState, useEffect, useMemo, useCallback, useRef, FormEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import PaymentsCard from "../../components/RecordPaymentModal";
import {
  createInvoice,
  updateInvoice,
  deleteInvoice,
  fetchInvoiceWithItems,
  clearInvoiceStatus,
  clearSelectedInvoice,
  CreateInvoiceDto,
  UpdateInvoiceDto,
  InvoiceItemInputDto,
} from "../../app/Slices/invoiceSlice";
import { fetchAllProducts } from "../../app/Slices/productSlice";
import { fetchAllCustomers } from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice";
import { fetchCompanies } from "../../app/Slices/companySlice";
import { showToast } from "../../app/Slices/toastSlice";
import { fetchSettings, verifyPin } from "../../app/Slices/settingSlice";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import VerifyPinModal from "../../components/VerifyPinModal";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaTrash,
  FaFileInvoiceDollar,
  FaUser,
  FaUserTie,
  FaToggleOn,
  FaPlus,
  FaTimes,
  FaBoxOpen,
  FaCalendarAlt,
  FaMoneyBillWave,
  FaListAlt,
  FaCalculator,
  FaPrint,
  FaSpinner,
  FaEye,
  FaBuilding,
} from "react-icons/fa";
import SearchableSelect from "../../components/SearchableSelect";
import InvoicePrintable, { PaperSize } from "./InvoicePrintable";
import html2canvas from "html2canvas-pro";
import { invoke } from "@tauri-apps/api/core";
import jsPDF from "jspdf";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";

const toNum = (val: unknown): number => {
  const n = typeof val === "string" ? parseFloat(val) : Number(val);
  return Number.isFinite(n) ? n : 0;
};

const STATUS_OPTIONS = ["partial", "paid", "cancelled"];

interface LineItemRow {
  key: string;
  product_id: number | null;
  quantity: number | "";
  unit_price: number | "";
  discount_percentage: number | "";
  manual_discount: number | "";
}

let rowKeyCounter = 0;
const makeEmptyRow = (): LineItemRow => ({
  key: `row-${++rowKeyCounter}`,
  product_id: null,
  quantity: 1,
  unit_price: "",
  discount_percentage: "",
  manual_discount: "",
});

const mapItemsToRows = (items: any[]): LineItemRow[] =>
  items.map((it) => ({
    key: `row-${++rowKeyCounter}`,
    product_id: it.product_id,
    quantity: it.quantity,
    unit_price: toNum(it.unit_price),
    discount_percentage:
      it.discount_percentage != null ? toNum(it.discount_percentage) : "",
    manual_discount:
      it.manual_discount != null && toNum(it.manual_discount) > 0
        ? toNum(it.manual_discount)
        : "",
  }));

// =====================================================
// ProductPicker
// =====================================================
interface ProductPickerProps {
  products: any[];
  value: number | null;
  onSelect: (product: any) => void;
  inputClassName: string;
  excludeIds?: number[];
}

const ProductPicker: React.FC<ProductPickerProps> = ({
  products,
  value,
  onSelect,
  inputClassName,
  excludeIds = [],
}) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 220 });
  const [highlightIndex, setHighlightIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selected = useMemo(
    () => products.find((p) => p.id === value) || null,
    [products, value]
  );

  const recalcPosition = useCallback(() => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const panelHeight = 224;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward =
      spaceBelow < panelHeight + 12 && rect.top > panelHeight + 12;

    setCoords({
      top: openUpward ? rect.top - panelHeight - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 288 - 8)),
      width: Math.max(rect.width, 220),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    recalcPosition();
    window.addEventListener("scroll", recalcPosition, true);
    window.addEventListener("resize", recalcPosition);
    return () => {
      window.removeEventListener("scroll", recalcPosition, true);
      window.removeEventListener("resize", recalcPosition);
    };
  }, [open, recalcPosition]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideWrapper = wrapperRef.current?.contains(target);
      const insidePanel = panelRef.current?.contains(target);
      if (!insideWrapper && !insidePanel) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const availableProducts = useMemo(
    () =>
      excludeIds.length === 0
        ? products
        : products.filter((p) => !excludeIds.includes(p.id)),
    [products, excludeIds]
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    const list = !q
      ? availableProducts
      : availableProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.barcode && p.barcode.toLowerCase().includes(q))
      );
    return list.slice(0, 50);
  }, [availableProducts, query]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, open]);

  useEffect(() => {
    itemRefs.current[highlightIndex]?.scrollIntoView({ block: "nearest" });
  }, [highlightIndex]);

  const selectAndClose = (p: any) => {
    onSelect(p);
    setOpen(false);
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const picked = filtered[highlightIndex];
      if (picked) selectAndClose(picked);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setQuery("");
    }
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <input
        type="text"
        value={open ? query : selected?.name || ""}
        onFocus={() => {
          setOpen(true);
          setQuery("");
        }}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search product..."
        className={inputClassName}
        autoComplete="off"
      />
      {open &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: Math.max(coords.width, 288),
              zIndex: 9999,
            }}
            className="max-h-56 overflow-y-auto bg-card-bg rounded-lg shadow-lg border border-border-col p-1"
          >
            {filtered.length === 0 ? (
              <p className="px-2 py-2 text-[11px] text-text-muted">
                No products found for this company.
              </p>
            ) : (
              filtered.map((p, idx) => (
                <button
                  type="button"
                  key={p.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onMouseEnter={() => setHighlightIndex(idx)}
                  onClick={() => selectAndClose(p)}
                  className={`w-full text-left px-2 py-1.5 rounded-md text-xs flex items-center justify-between gap-2 cursor-pointer ${idx === highlightIndex
                    ? "bg-orange-100 dark:bg-slate-700 text-orange-700 dark:text-orange-400 font-medium"
                    : p.id === value
                      ? "bg-orange-50/70 dark:bg-slate-800/50 text-orange-700 dark:text-orange-400 font-medium"
                      : "text-text-main hover:bg-orange-50 dark:hover:bg-slate-800"
                    }`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-[10px] text-text-muted shrink-0">
                    Rs. {toNum(p.selling_price).toLocaleString()}
                  </span>
                </button>
              ))
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

// =====================================================
// Section Header helper
// =====================================================
const SectionHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  accent?: string;
}> = ({ icon, title, subtitle, accent = "text-orange-600" }) => (
  <div className="flex items-start gap-3 pb-3 mb-4 border-b border-border-col">
    <div
      className={`w-8 h-8 rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 dark:from-orange-900/20 dark:to-orange-800/20 dark:border-orange-900/50 flex items-center justify-center shrink-0 ${accent}`}
    >
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <h2 className="text-sm font-bold text-text-main">{title}</h2>
      <p className="text-[11px] text-text-muted">{subtitle}</p>
    </div>
  </div>
);

// =====================================================
// Main Component
// =====================================================
const Invoice_Create_Update: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { selectedInvoiceWithItems, loading } = useSelector(
    (state: RootState) => state.invoice
  );
  const { invoicePayments } = useSelector(
    (state: RootState) => state.payment
  );
  const { settings } = useSelector((state: RootState) => state.setting);
  const { products } = useSelector((state: RootState) => state.product);
  const { customers } = useSelector((state: RootState) => state.customer);
  const { employees } = useSelector((state: RootState) => state.employee);
  const { companies } = useSelector((state: RootState) => state.company);

  // Form States
  const [companyId, setCompanyId] = useState<number | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string>("");
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [status, setStatus] = useState<string>("partial");
  const [taxAmount, setTaxAmount] = useState<number | "">(0);
  const [extraDiscount, setExtraDiscount] = useState<number | "">(0);

  const [rows, setRows] = useState<LineItemRow[]>([makeEmptyRow()]);

  const [touched, setTouched] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [invoiceDate, setInvoiceDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // PIN Verification States
  const [showPinModal, setShowPinModal] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [pinAction, setPinAction] = useState<"save" | "delete">("save");

  // ✅ NEW: Print States
  const [batchInvoices, setBatchInvoices] = useState<any[] | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [printingId, setPrintingId] = useState<number | null>(null);
  const [paperSize, setPaperSize] = useState<PaperSize>("a4");
  const printBatchRef = useRef<HTMLDivElement>(null);

  const generateInvoiceNumber = useCallback(() => {
    if (isGenerating || isEdit) return;
    setIsGenerating(true);
    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      const datePart = `${year}${month}${day}`;
      const randomPart = String(Math.floor(Math.random() * 900) + 100);
      setInvoiceNumber(`INV-${datePart}-${randomPart}`);
    } catch (error) {
      const stamp = Date.now().toString().slice(-8);
      setInvoiceNumber(`INV-${stamp}`);
    } finally {
      setIsGenerating(false);
    }
  }, [isGenerating, isEdit]);

  useEffect(() => {
    dispatch(fetchAllProducts());
    dispatch(fetchAllCustomers());
    dispatch(fetchAllEmployees());
    dispatch(fetchCompanies());
    dispatch(fetchSettings());

    if (isEdit && id) {
      dispatch(fetchInvoiceWithItems(Number(id)));
    } else {
      dispatch(clearSelectedInvoice());
    }
  }, [dispatch, id, isEdit]);

  useEffect(() => {
    if (
      isEdit &&
      selectedInvoiceWithItems &&
      selectedInvoiceWithItems.id === Number(id)
    ) {
      setInvoiceNumber(selectedInvoiceWithItems.invoice_number);
      setCompanyId(selectedInvoiceWithItems.company_id);
      setCustomerId(selectedInvoiceWithItems.customer_id);
      setEmployeeId(selectedInvoiceWithItems.employee_id);
      setStatus(selectedInvoiceWithItems.status);
      setTaxAmount(toNum(selectedInvoiceWithItems.tax_amount));
      setExtraDiscount(toNum(selectedInvoiceWithItems.discount_amount));
      setInvoiceDate(
        selectedInvoiceWithItems.created_at
          ? selectedInvoiceWithItems.created_at.split("T")[0]
          : new Date().toISOString().split("T")[0]
      );

      const loaded = mapItemsToRows(selectedInvoiceWithItems.items || []);
      setRows(loaded.length > 0 ? loaded : [makeEmptyRow()]);
    }
  }, [isEdit, id, selectedInvoiceWithItems]);

  useEffect(() => {
    if (!isEdit && !invoiceNumber) {
      generateInvoiceNumber();
    }
  }, [isEdit, generateInvoiceNumber]);

  const nameErr = touched && !invoiceNumber.trim();
  const employeeErr = touched && !employeeId;
  const companyErr = touched && !companyId;

  // ✅ Theme Input Class
  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-text-main bg-input-bg rounded-lg border transition-all duration-200 outline-none placeholder:text-text-muted ${err
      ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
      : "border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  const cellInputClass =
    "w-full px-2 py-1.5 text-xs text-text-main bg-transparent outline-none focus:bg-orange-50/60 dark:focus:bg-slate-700 rounded-md transition-all";

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, makeEmptyRow()]);
  }, []);

  const removeRow = useCallback((key: string) => {
    setRows((prev) => prev.filter((r) => r.key !== key));
  }, []);

  const updateRow = useCallback(
    (key: string, field: keyof LineItemRow, value: any) => {
      setRows((prev) =>
        prev.map((r) => {
          if (r.key !== key) return r;
          const next = { ...r, [field]: value };
          if (
            field === "product_id" &&
            (next.unit_price === "" || next.unit_price === 0)
          ) {
            const prod = products.find((p) => p.id === Number(value));
            if (prod) next.unit_price = toNum(prod.selling_price);
          }
          return next;
        })
      );
    },
    [products]
  );

  const computeLine = useCallback((row: LineItemRow) => {
    const qty = toNum(row.quantity);
    const price = toNum(row.unit_price);
    const subtotalBefore = qty * price;
    const discountValue =
      row.manual_discount !== ""
        ? toNum(row.manual_discount)
        : row.discount_percentage !== ""
          ? subtotalBefore * (toNum(row.discount_percentage) / 100)
          : 0;
    const subtotal = Math.max(subtotalBefore - discountValue, 0);
    return { subtotalBefore, discountValue, subtotal };
  }, []);

  const totals = useMemo(() => {
    let totalAmount = 0;
    let itemsDiscount = 0;

    rows.forEach((r) => {
      if (!r.product_id) return;
      const { subtotalBefore, discountValue } = computeLine(r);
      totalAmount += subtotalBefore;
      itemsDiscount += discountValue;
    });

    const discountAmount = itemsDiscount + toNum(extraDiscount);
    const tax = toNum(taxAmount);
    const grandTotal = Math.max(totalAmount - discountAmount + tax, 0);

    const paidAmount = invoicePayments.reduce(
      (s, p) => s + toNum(p.amount),
      0
    );
    const due = Math.max(grandTotal - paidAmount, 0);
    const overpaid = Math.max(paidAmount - grandTotal, 0);
    const computedStatus =
      paidAmount >= grandTotal && grandTotal > 0
        ? "paid"
        : paidAmount > 0
          ? "partial"
          : "partial";

    return {
      totalAmount,
      itemsDiscount,
      discountAmount,
      tax,
      grandTotal,
      paidAmount,
      due,
      overpaid,
      computedStatus,
    };
  }, [rows, extraDiscount, taxAmount, computeLine, invoicePayments]);

  useEffect(() => {
    if (!isEdit) return;
    if (status === "cancelled") return;
    const target = totals.computedStatus;
    if (target !== status) {
      setStatus(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totals.computedStatus, isEdit]);

  const buildItemsPayload = useCallback((): InvoiceItemInputDto[] => {
    return rows
      .filter((r) => r.product_id && toNum(r.quantity) > 0)
      .map((r) => {
        const { discountValue, subtotal } = computeLine(r);
        return {
          product_id: Number(r.product_id),
          quantity: toNum(r.quantity),
          unit_price: toNum(r.unit_price),
          discount_percentage:
            r.discount_percentage === "" ? null : toNum(r.discount_percentage),
          manual_discount:
            r.manual_discount === "" ? null : toNum(r.manual_discount),
          total_discount: discountValue || null,
          subtotal,
        };
      });
  }, [rows, computeLine]);

  const executeSave = async () => {
    try {
      const items = buildItemsPayload();

      if (items.length === 0) {
        dispatch(
          showToast({
            type: "error",
            message: isEdit
              ? "Add at least one line item before updating."
              : "Add at least one line item before saving.",
          })
        );
        return;
      }

      if (!employeeId) {
        dispatch(showToast({ type: "error", message: "Employee is required." }));
        return;
      }
      if (!companyId) {
        dispatch(showToast({ type: "error", message: "Company is required." }));
        return;
      }

      if (isEdit && id) {
        const payload: UpdateInvoiceDto = {
          id: Number(id),
          invoice_number: invoiceNumber.trim(),
          company_id: Number(companyId),
          customer_id: customerId,
          employee_id: Number(employeeId),
          total_amount: totals.totalAmount,
          discount_amount: totals.discountAmount || null,
          tax_amount: totals.tax || null,
          grand_total: totals.grandTotal,
          due_amount: totals.due,
          status,
          created_at: invoiceDate,
          items,
        };
        await dispatch(updateInvoice(payload)).unwrap();
        dispatch(
          showToast({ type: "success", message: "Invoice updated successfully!" })
        );
      } else {
        const response = await dispatch(createInvoice({
          invoice_number: invoiceNumber.trim(),
          company_id: Number(companyId),
          customer_id: customerId,
          employee_id: Number(employeeId),
          total_amount: totals.totalAmount,
          discount_amount: totals.discountAmount || null,
          tax_amount: totals.tax || null,
          grand_total: totals.grandTotal,
          due_amount: totals.due,
          status,
          items,
          created_at: invoiceDate,
        })).unwrap();

        dispatch(
          showToast({ type: "success", message: "Invoice created successfully!" })
        );

        if (response && response.id) {
          await dispatch(fetchInvoiceWithItems(response.id));
          navigate(`/invoices/edit/${response.id}`, { replace: true });
        }
      }
    } catch (err: any) {
      console.error("Failed to save invoice:", err);
      dispatch(
        showToast({
          type: "error",
          message: err?.message || "Failed to save invoice. Please try again.",
        })
      );
    }
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!invoiceNumber.trim() || !employeeId || !companyId) return;

    if (isEdit) {
      const hasInvoicePin = settings["invoice_edit_pin"] && settings["invoice_edit_pin"].trim() !== "";
      if (hasInvoicePin) {
        setPinAction("save");
        setShowPinModal(true);
        return;
      }
    }

    executeSave();
  };

  // ✅ Handle Delete Intercept
  const handleDeleteConfirm = () => {
    // 1. Pehle Confirmation Modal ko band karo
    setShowDeleteModal(false);

    // 2. Settings se PIN check karo
    const savedPin = settings?.invoice_edit_pin;
    const hasInvoicePin = savedPin && savedPin.trim() !== "";

    // 3. Agar PIN set hai, toh PIN Modal kholo
    if (hasInvoicePin) {
      setPinAction("delete");
      setShowPinModal(true);
    } else {
      // Agar PIN set nahi hai, toh direct delete karo
      executeDelete();
    }
  };

  const executeDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteInvoice(Number(id))).unwrap();
      dispatch(
        showToast({ type: "success", message: "Invoice deleted successfully!" })
      );
      navigate("/invoices");
    } catch (err: any) {
      console.error("Failed to delete invoice:", err);
      dispatch(
        showToast({
          type: "error",
          message: err?.message || "Failed to delete invoice.",
        })
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleVerifyPin = async (pin: string) => {
    setIsVerifying(true);
    try {
      const isValid = await dispatch(
        verifyPin({ pinType: "invoice_edit_pin", enteredPin: pin })
      ).unwrap();

      if (isValid) {
        dispatch(showToast({ type: "success", message: "PIN verified successfully!" }));
        setShowPinModal(false);

        if (pinAction === "delete") {
          await executeDelete();
        } else {
          await executeSave();
        }
      } else {
        dispatch(showToast({ type: "error", message: "Incorrect PIN. Please try again." }));
      }
    } catch (err: any) {
      dispatch(showToast({ type: "error", message: err?.message || "PIN verification failed." }));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleReset = () => {
    setTouched(false);
    setStatus("partial");
    setTaxAmount(0);
    setExtraDiscount(0);
    dispatch(clearInvoiceStatus());

    if (isEdit && selectedInvoiceWithItems) {
      setInvoiceNumber(selectedInvoiceWithItems.invoice_number);
      setCompanyId(selectedInvoiceWithItems.company_id);
      setCustomerId(selectedInvoiceWithItems.customer_id);
      setEmployeeId(selectedInvoiceWithItems.employee_id);
      setStatus(selectedInvoiceWithItems.status);
      setTaxAmount(toNum(selectedInvoiceWithItems.tax_amount));
      setExtraDiscount(toNum(selectedInvoiceWithItems.discount_amount));
      setInvoiceDate(
        selectedInvoiceWithItems.created_at
          ? selectedInvoiceWithItems.created_at.split("T")[0]
          : new Date().toISOString().split("T")[0]
      );
      const loaded = mapItemsToRows(selectedInvoiceWithItems.items || []);
      setRows(loaded.length > 0 ? loaded : [makeEmptyRow()]);
    } else {
      setInvoiceNumber("");
      setCompanyId(null);
      setCustomerId(null);
      setEmployeeId(null);
      setInvoiceDate(new Date().toISOString().split("T")[0]);
      setRows([makeEmptyRow()]);
      generateInvoiceNumber();
    }
  };

  const statusBadge = (s: string) => {
    switch (s) {
      case "paid":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50";
      case "partial":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/50";
      case "cancelled":
        return "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/50";
      default:
        return "bg-gray-100 text-gray-600 border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
    }
  };

  // ✅ Print Data Fetch (Merge System)
  const handlePrintClick = async () => {
    if (!isEdit || !id) return;
    setPrintingId(Number(id));

    try {
      const batch: any = await invoke("get_print_batch_command", {
        invoiceId: Number(id),
      });

      if (!batch || !batch.invoices || batch.invoices.length === 0) {
        throw new Error("No invoices found for this customer on this date.");
      }

      setBatchInvoices(batch.invoices);
      setPaperSize(batch.suggested_paper_size || "a4");
      setShowPrintModal(true);
    } catch (err: any) {
      dispatch(showToast({ type: "error", message: err || "Failed to load print data" }));
    } finally {
      setPrintingId(null);
    }
  };

  // ✅ Execute Action (Print / Save PDF)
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
        dispatch(showToast({ type: "success", message: "Printed successfully!" }));
      } catch (printErr) {
        console.warn("Printer not found, saving PDF instead...", printErr);
      }

      if (!printSuccess) {
        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: paperSize });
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
        const datePart = new Date(batchInvoices?.[0]?.created_at || new Date()).toISOString().slice(0, 10);
        const safeName = `${customerName.replace(/[^a-zA-Z0-9]/g, "_")}-${datePart}.pdf`;

        const path = await save({
          defaultPath: safeName,
          filters: [{ name: "PDF", extensions: ["pdf"] }],
        });

        if (path) {
          const bytes = new Uint8Array(pdf.output("arraybuffer"));
          await writeFile(path, bytes);
          dispatch(showToast({ type: "success", message: `Printer nahi mila. Saved as PDF.` }));
        }
      }

      setShowPrintModal(false);
    } catch (err: any) {
      console.error("Print/PDF Error:", err);
      dispatch(showToast({ type: "error", message: "Failed to process. Please try again." }));
    } finally {
      setIsProcessing(false);
    }
  };

  // ✅ Filtered Lists (Company -> Employee -> Customer)
  const companyProducts = useMemo(() => {
    if (!companyId) return [];
    return products.filter((p: any) => p.company_id === companyId);
  }, [products, companyId]);

  // const companyEmployees = useMemo(() => {
  //   if (!companyId) return [];
  //   return employees.filter((e: any) => e.company_id === companyId);
  // }, [employees, companyId]);

  // const employeeCustomers = useMemo(() => {
  //   if (!employeeId) return [];
  //   return customers.filter((c: any) => c.employee_id === employeeId);
  // }, [customers, employeeId]);

  // ✅ Saare employees (koi filter nahi)
  const allEmployees = useMemo(() => {
    return employees.map((e: any) => ({ id: e.id, name: e.name }));
  }, [employees]);

  // ✅ Saare customers (koi filter nahi)
  const allCustomers = useMemo(() => {
    return customers.map((c: any) => ({ id: c.id, name: c.name }));
  }, [customers]);

  return (
    <div className="w-full space-y-4 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-3 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/invoices")}
            className="p-2 rounded-lg border border-border-col text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title="Back to Invoices"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
              {isEdit ? "Edit Invoice" : "Create New Invoice"}
            </h1>
            <p className="text-xs text-text-muted">
              {isEdit
                ? `Updating invoice record for ID: #${id}`
                : "Add line items, customer, and payment details for a new sale."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isEdit && id && (
            <button
              type="button"
              onClick={() => navigate(`/invoices/view/${id}`, { state: { fromEdit: true } })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-blue-600 bg-blue-50 hover:bg-blue-100 hover:border-blue-300 transition-all cursor-pointer text-xs font-semibold shadow-xs active:scale-95 dark:bg-blue-900/20 dark:border-blue-900/50 dark:text-blue-400 dark:hover:bg-blue-900/40"
            >
              <FaEye className="text-[10px]" /> View
            </button>
          )}

          {isEdit && id && (
            <button
              type="button"
              onClick={handlePrintClick}
              disabled={printingId === Number(id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-card-bg hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 transition-all cursor-pointer text-xs font-semibold shadow-xs active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed dark:hover:bg-orange-900/20 dark:hover:border-orange-900/50 dark:hover:text-orange-400"
            >
              {printingId === Number(id) ? <FaSpinner className="text-[10px] animate-spin" /> : <FaPrint className="text-[10px]" />}
              {printingId === Number(id) ? "Loading..." : "Print"}
            </button>
          )}

          {isEdit && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
            >
              <FaTrash className="text-[10px]" /> Delete
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Invoice" : "Save Invoice"}
          </button>
        </div>
      </div>

      {/* SECTION 1: INVOICE DETAILS */}
      <div className="bg-card-bg rounded-xl border border-border-col shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 pb-3 mb-5 border-b border-border-col">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border border-orange-200 dark:border-orange-900/50 flex items-center justify-center shrink-0 text-orange-600 dark:text-orange-400">
                <FaFileInvoiceDollar className="text-xs" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-main">Invoice Details</h2>
                <p className="text-[11px] text-text-muted">
                  Basic information about the invoice.
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusBadge(status)}`}
            >
              {status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            {/* ✅ Company Selection (Sab se pehle) */}
            <div className="md:col-span-3">
              <SearchableSelect
                label="Company (Root)"
                options={companies.map((c: any) => ({ id: c.id, name: c.name }))}
                value={companyId ?? ""}
                onChange={(val) => {
                  setCompanyId(val === "" ? null : val);
                  setEmployeeId(null); // ✅ Reset Employee
                  setCustomerId(null); // ✅ Reset Customer
                  setRows([makeEmptyRow()]); // ✅ Reset Line Items
                }}
                placeholder="-- Select Company --"
                required={true}
                error={companyErr}
                errorMessage="Please select a company."
                icon={<FaBuilding className="text-text-muted text-[10px]" />}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaFileInvoiceDollar className="text-text-muted" /> Invoice Number{" "}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(nameErr)}
                placeholder="INV-20250115-001"
                disabled={isEdit}
              />
              {nameErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Invoice number is required.
                </p>
              )}
            </div>

            {/* ✅ Employee Filtered by Company
            <SearchableSelect
              label="Employee"
              options={allEmployees.map((e: any) => ({ id: e.id, name: e.name }))}
              value={employeeId ?? ""}
              onChange={(val) => {
                setEmployeeId(val === "" ? null : val);
                setCustomerId(null); // ✅ Reset Customer on Employee Change
              }}
              placeholder={companyId ? "-- Select Employee --" : "Select Company First"}
              required={true}
              error={employeeErr}
              errorMessage="Please select an employee."
              icon={<FaUserTie className="text-text-muted text-[10px]" />}
            />

            ✅ Customer Filtered by Employee
            <SearchableSelect
              label="Customer"
              options={allCustomers.map((c: any) => ({ id: c.id, name: c.name }))}
              value={customerId ?? ""}
              onChange={(val) => setCustomerId(val === "" ? null : val)}
              placeholder={employeeId ? "-- Select Customer --" : "Select Employee First"}
              required={false}
              icon={<FaUser className="text-text-muted text-[10px]" />}
            /> */}

            {/* Employee — saare */}
            <SearchableSelect
              label="Employee"
              options={allEmployees}
              value={employeeId ?? ""}
              onChange={(val) => setEmployeeId(val === "" ? null : val)}
              placeholder="-- Select Employee --"
              required={true}
              error={employeeErr}
              errorMessage="Please select an employee."
              icon={<FaUserTie className="text-text-muted text-[10px]" />}
            />

            {/* Customer — saare */}
            <SearchableSelect
              label="Customer"
              options={allCustomers}
              value={customerId ?? ""}
              onChange={(val) => setCustomerId(val === "" ? null : val)}
              placeholder="-- Select Customer --"
              required={false}
              icon={<FaUser className="text-text-muted text-[10px]" />}
            />

            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaToggleOn className="text-text-muted" /> Status
                </span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={`${inputClass()} capitalize cursor-pointer`}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s} className="capitalize">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaCalendarAlt className="text-text-muted" /> Invoice Date
                </span>
              </label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className={`${inputClass()} cursor-pointer`}
                style={{ colorScheme: "light" }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: LINE ITEMS */}
      <div className="bg-card-bg rounded-xl border border-border-col shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-border-col">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border border-orange-200 dark:border-orange-900/50 flex items-center justify-center shrink-0 text-orange-600 dark:text-orange-400">
                <FaListAlt className="text-xs" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-main">Line Items</h2>
                <p className="text-[11px] text-text-muted">
                  Products, quantities, and discounts for this invoice.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addRow}
              disabled={!companyId}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <FaPlus className="text-[10px]" /> Add Row
            </button>
          </div>

          <div className="border border-border-col rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-main-bg/50 border-b border-border-col text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                    <th className="py-2.5 px-3 w-10">#</th>
                    <th className="py-2.5 px-3 min-w-[220px]">Product</th>
                    <th className="py-2.5 px-3 w-24">Qty</th>
                    <th className="py-2.5 px-3 w-28">Unit Price</th>
                    <th className="py-2.5 px-3 w-24">Disc %</th>
                    <th className="py-2.5 px-3 w-28">Manual Disc.</th>
                    <th className="py-2.5 px-3 w-32 text-right">Line Total</th>
                    <th className="py-2.5 px-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-col">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-text-muted text-xs">
                        {companyId ? 'No line items yet. Click "Add Row" to start adding products.' : 'Please select a Company first to add items.'}
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, idx) => {
                      const { subtotal } = computeLine(row);
                      const usedElsewhere = rows
                        .filter((r) => r.key !== row.key && r.product_id !== null)
                        .map((r) => r.product_id as number);
                      return (
                        <tr key={row.key} className="text-xs text-text-main hover:bg-orange-50/20 dark:hover:bg-slate-700/50">
                          <td className="py-1 px-3 text-text-muted">{idx + 1}</td>
                          <td className="py-1 px-2">
                            <ProductPicker
                              products={companyProducts} // ✅ Sirf selected company ke products
                              value={row.product_id}
                              excludeIds={usedElsewhere}
                              onSelect={(prod) => updateRow(row.key, "product_id", prod.id)}
                              inputClassName={cellInputClass}
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="number"
                              min={1}
                              value={row.quantity}
                              onChange={(e) =>
                                updateRow(row.key, "quantity", e.target.value === "" ? "" : Number(e.target.value))
                              }
                              className={cellInputClass}
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="number"
                              step="0.01"
                              value={row.unit_price}
                              onChange={(e) =>
                                updateRow(row.key, "unit_price", e.target.value === "" ? "" : Number(e.target.value))
                              }
                              className={cellInputClass}
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="number"
                              step="0.01"
                              placeholder="—"
                              value={row.discount_percentage}
                              onChange={(e) =>
                                updateRow(row.key, "discount_percentage", e.target.value === "" ? "" : Number(e.target.value))
                              }
                              disabled={row.manual_discount !== ""}
                              className={`${cellInputClass} disabled:opacity-40`}
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="number"
                              step="0.01"
                              placeholder="—"
                              value={row.manual_discount}
                              onChange={(e) =>
                                updateRow(row.key, "manual_discount", e.target.value === "" ? "" : Number(e.target.value))
                              }
                              disabled={row.discount_percentage !== ""}
                              className={`${cellInputClass} disabled:opacity-40`}
                            />
                          </td>
                          <td className="py-1 px-3 text-right font-semibold text-text-main">
                            Rs. {subtotal.toLocaleString()}
                          </td>
                          <td className="py-1 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeRow(row.key)}
                              title="Remove row"
                              className="text-text-muted hover:text-red-600 transition-all cursor-pointer"
                            >
                              <FaTimes className="text-[11px]" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={addRow}
              disabled={!companyId}
              className="w-full py-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-text-muted hover:text-orange-600 hover:bg-orange-50/50 dark:hover:bg-slate-700 border-t border-border-col transition-all cursor-pointer disabled:opacity-50"
            >
              <FaBoxOpen className="text-[10px]" /> Add Another Line Item
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 3: PAYMENTS (edit only) */}
      {isEdit && id && (
        <div className="bg-card-bg rounded-xl border border-border-col shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6">
            <PaymentsCard
              invoiceId={Number(id)}
              invoiceGrandTotal={totals.grandTotal}
              customerId={customerId}
              employeeId={employeeId}
            />
          </div>
        </div>
      )}

      {/* SECTION 4: TOTALS */}
      <div className="bg-card-bg rounded-xl border border-border-col shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6">
          <SectionHeader
            icon={<FaCalculator className="text-xs" />}
            title="Totals & Adjustments"
            subtitle="Extra discount and tax applied on line-item totals."
          />

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-2 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  Extra Discount (Rs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={extraDiscount}
                  onChange={(e) => setExtraDiscount(e.target.value === "" ? "" : Number(e.target.value))}
                  className={inputClass()}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  Tax Amount (Rs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(e.target.value === "" ? "" : Number(e.target.value))}
                  className={inputClass()}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="lg:col-span-3 bg-main-bg/30 rounded-xl border border-border-col p-5 space-y-2 text-xs">
              <div className="flex items-center justify-between text-text-muted">
                <span>Items Subtotal</span>
                <span className="font-semibold text-text-main">
                  Rs. {totals.totalAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-text-muted">
                <span>Total Discount</span>
                <span className="font-semibold text-red-500">
                  − Rs. {totals.discountAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-text-muted">
                <span>Tax</span>
                <span className="font-semibold text-text-main">
                  + Rs. {totals.tax.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 mt-1 border-t-2 border-border-col">
                <span className="font-bold text-text-main text-sm">Grand Total</span>
                <span className="font-bold text-text-main text-sm">
                  Rs. {totals.grandTotal.toLocaleString()}
                </span>
              </div>

              {totals.paidAmount > 0 && (
                <div className="flex items-center justify-between pt-2 mt-1 border-t border-border-col">
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                    <FaMoneyBillWave className="text-[10px]" /> Paid
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    − Rs. {totals.paidAmount.toLocaleString()}
                  </span>
                </div>
              )}

              <div
                className={`flex items-center justify-between pt-2 mt-1 border-t border-border-col ${totals.overpaid > 0
                  ? "text-blue-600 dark:text-blue-400"
                  : totals.due > 0
                    ? "text-red-500 dark:text-red-400"
                    : "text-emerald-600 dark:text-emerald-400"
                  }`}
              >
                <span className="font-bold text-sm">
                  {totals.overpaid > 0
                    ? "Change / Overpaid"
                    : totals.due > 0
                      ? "Balance Due"
                      : "✓ Fully Paid"}
                </span>
                <span className="font-bold text-sm">
                  Rs. {(totals.overpaid > 0 ? totals.overpaid : totals.due).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Invoice"
        itemName={invoiceNumber}
        message={`Are you sure you want to delete invoice "${invoiceNumber}"? This action cannot be undone.`}
        isDeleting={isDeleting}
      />

      {/* PIN VERIFICATION MODAL */}
      <VerifyPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onVerify={handleVerifyPin}
        isVerifying={isVerifying}
      />

      {/* ✅ PRINT PREVIEW MODAL */}
      {showPrintModal && batchInvoices && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm print:hidden">
          <div className="bg-card-bg w-full max-w-5xl rounded-xl shadow-2xl border border-border-col flex flex-col max-h-[90vh]">

            <div className="px-5 py-3 border-b border-border-col flex justify-between bg-main-bg/50 rounded-t-xl">
              <h2 className="font-bold text-text-main flex items-center gap-2">
                <FaPrint className="text-orange-500" /> Print Preview ({batchInvoices.length} Invoices Merged)
              </h2>
              <button onClick={() => setShowPrintModal(false)} className="text-text-muted hover:text-red-500"><FaTimes /></button>
            </div>

            <div className="px-5 py-3 border-b border-border-col flex justify-center gap-4 bg-card-bg">
              <span className="text-sm font-semibold text-text-muted mt-1">Paper Size:</span>
              <div className="flex gap-2 bg-main-bg p-1 rounded-lg border border-border-col">
                <button onClick={() => setPaperSize("a4")} className={`px-6 py-1 rounded-md text-xs font-bold transition-all ${paperSize === "a4" ? "bg-white dark:bg-slate-700 shadow-sm text-orange-600" : "text-text-muted"}`}>A4</button>
                <button onClick={() => setPaperSize("a5")} className={`px-6 py-1 rounded-md text-xs font-bold transition-all ${paperSize === "a5" ? "bg-white dark:bg-slate-700 shadow-sm text-orange-600" : "text-text-muted"}`}>A5</button>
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
              <button onClick={() => setShowPrintModal(false)} disabled={isProcessing} className="px-4 py-2 text-xs font-semibold text-text-main border border-border-col rounded-lg hover:bg-gray-100 transition-all">Cancel</button>
              <button onClick={executeAction} disabled={isProcessing} className="px-6 py-2 text-xs font-semibold text-white bg-orange-600 rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-all shadow-md">
                {isProcessing ? "Processing..." : "Confirm & Print / Save PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoice_Create_Update;