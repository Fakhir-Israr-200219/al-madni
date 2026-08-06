import React, { useState, useEffect, useMemo, useCallback, useRef, FormEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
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
import { showToast } from "../../app/Slices/toastSlice";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaTrash,
  FaFileInvoiceDollar,
  FaUser,
  FaUserTie,
  FaMoneyBillWave,
  FaToggleOn,
  FaPlus,
  FaTimes,
  FaBoxOpen,
  FaSyncAlt,
  FaLock,
  FaCalendarAlt,
} from "react-icons/fa";
import SearchableSelect from "../../components/SearchableSelect";

// rust_decimal serializes as a STRING by default unless "serde-float" is enabled.
// Always coerce before doing math on any amount/price coming from the backend.
const toNum = (val: unknown): number => {
  const n = typeof val === "string" ? parseFloat(val) : Number(val);
  return Number.isFinite(n) ? n : 0;
};

const STATUS_OPTIONS = ["pending", "paid", "partial", "cancelled", "refunded"];
const PAYMENT_METHOD_OPTIONS = ["cash", "card", "bank_transfer", "credit"];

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

// Searchable product combobox for a grid cell — filters by name/SKU/barcode as you type.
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

  const selected = useMemo(() => products.find((p) => p.id === value) || null, [products, value]);

  const recalcPosition = useCallback(() => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const panelHeight = 224; // matches max-h-56
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < panelHeight + 12 && rect.top > panelHeight + 12;

    setCoords({
      top: openUpward ? rect.top - panelHeight - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 288 - 8)),
      width: Math.max(rect.width, 220),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    recalcPosition();
    // capture=true so this fires even for scroll inside the table's overflow-x-auto wrapper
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
    () => (excludeIds.length === 0 ? products : products.filter((p) => !excludeIds.includes(p.id))),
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

  // Reset highlight whenever the list changes or the dropdown (re)opens
  useEffect(() => {
    setHighlightIndex(0);
  }, [query, open]);

  // Keep the highlighted row scrolled into view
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
            className="max-h-56 overflow-y-auto bg-white rounded-lg shadow-lg border border-gray-100 p-1"
          >
            {filtered.length === 0 ? (
              <p className="px-2 py-2 text-[11px] text-gray-400">No products found.</p>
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
                    ? "bg-orange-100 text-orange-700 font-medium"
                    : p.id === value
                      ? "bg-orange-50/70 text-orange-700 font-medium"
                      : "text-gray-700 hover:bg-orange-50"
                    }`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-[10px] text-gray-400 shrink-0">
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

const Invoice_Create_Update: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { selectedInvoiceWithItems, statusMsg, error, loading } = useSelector(
    (state: RootState) => state.invoice
  );
  const { products } = useSelector((state: RootState) => state.product);
  const { customers } = useSelector((state: RootState) => state.customer);
  const { employees } = useSelector((state: RootState) => state.employee);

  // Header fields
  const [invoiceNumber, setInvoiceNumber] = useState<string>("");
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [status, setStatus] = useState<string>("pending");
  const [paidAmount, setPaidAmount] = useState<number | "">(0);
  const [taxAmount, setTaxAmount] = useState<number | "">(0);
  const [extraDiscount, setExtraDiscount] = useState<number | "">(0);

  // Line items (create mode only — see banner note in edit mode)
  const [rows, setRows] = useState<LineItemRow[]>([makeEmptyRow()]);

  const [touched, setTouched] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // Invoice_Create_Update.tsx - States ke sath add karein
  const [invoiceDate, setInvoiceDate] = useState<string>(() => {
    // Default to today's date
    return new Date().toISOString().split('T')[0];
  });
  // Invoice_Create_Update component ke andar
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const generateInvoiceNumber = useCallback(() => {
    if (isGenerating || isEdit) return;
    setIsGenerating(true);

    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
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
  // Fetch reference data + existing invoice (edit mode)
  useEffect(() => {
    dispatch(fetchAllProducts());
    dispatch(fetchAllCustomers());
    dispatch(fetchAllEmployees());

    if (isEdit && id) {
      dispatch(fetchInvoiceWithItems(Number(id)));
    } else {
      dispatch(clearSelectedInvoice());
    }
  }, [dispatch, id, isEdit]);

  // Pre-fill header fields when the existing invoice arrives
  useEffect(() => {
    if (isEdit && selectedInvoiceWithItems && selectedInvoiceWithItems.id === Number(id)) {
      setInvoiceNumber(selectedInvoiceWithItems.invoice_number);
      setCustomerId(selectedInvoiceWithItems.customer_id);
      setEmployeeId(selectedInvoiceWithItems.employee_id);
      setPaymentMethod(selectedInvoiceWithItems.payment_method);
      setStatus(selectedInvoiceWithItems.status);
      setPaidAmount(toNum(selectedInvoiceWithItems.paid_amount));
      setTaxAmount(toNum(selectedInvoiceWithItems.tax_amount));
      setExtraDiscount(toNum(selectedInvoiceWithItems.discount_amount));
    }
  }, [isEdit, id, selectedInvoiceWithItems]);
  useEffect(() => {
    if (!isEdit && !invoiceNumber) {
      generateInvoiceNumber();
    }
  }, [isEdit, generateInvoiceNumber]);

  const nameErr = touched && !invoiceNumber.trim();
  const employeeErr = touched && !employeeId;

  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${err
      ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
      : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  const cellInputClass =
    "w-full px-2 py-1.5 text-xs text-gray-800 bg-transparent outline-none focus:bg-orange-50/60 rounded-md transition-all";

  /* ---------- Line Item Grid Helpers ---------- */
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
          // Auto-fill unit price from the selected product if it's still empty
          if (field === "product_id" && (next.unit_price === "" || next.unit_price === 0)) {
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

  /* ---------- Totals ---------- */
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
    const paid = toNum(paidAmount);
    const due = grandTotal - paid;

    return { totalAmount, itemsDiscount, discountAmount, tax, grandTotal, paid, due };
  }, [rows, extraDiscount, taxAmount, paidAmount, computeLine]);

  /* ---------- Save / Reset / Delete ---------- */

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!invoiceNumber.trim() || !employeeId) return;

    try {
      if (isEdit && id) {
        // Backend's UpdateInvoiceDto/update_invoice has no line-item handling yet —
        // only header fields are sent here.
        const payload: UpdateInvoiceDto = {
          id: Number(id),
          invoice_number: invoiceNumber.trim(),
          customer_id: customerId,
          employee_id: employeeId,
          total_amount: totals.totalAmount,
          discount_amount: totals.discountAmount || null,
          tax_amount: totals.tax || null,
          grand_total: totals.grandTotal,
          paid_amount: totals.paid,
          due_amount: totals.due,
          payment_method: paymentMethod,
          status,
          created_at: invoiceDate
        };
        await dispatch(updateInvoice(payload)).unwrap();
        dispatch(showToast({ type: "success", message: "Invoice updated successfully!" }));
      } else {
        const items: InvoiceItemInputDto[] = rows
          .filter((r) => r.product_id && toNum(r.quantity) > 0)
          .map((r) => {
            const { discountValue, subtotal } = computeLine(r);
            return {
              product_id: Number(r.product_id),
              quantity: toNum(r.quantity),
              unit_price: toNum(r.unit_price),
              discount_percentage: r.discount_percentage === "" ? null : toNum(r.discount_percentage),
              manual_discount: r.manual_discount === "" ? null : toNum(r.manual_discount),
              total_discount: discountValue || null,
              subtotal,
            };
          });

        if (items.length === 0) {
          dispatch(
            showToast({ type: "error", message: "Add at least one line item before saving." })
          );
          return;
        }

        const payload: CreateInvoiceDto = {
          invoice_number: invoiceNumber.trim(),
          customer_id: customerId,
          employee_id: employeeId,
          total_amount: totals.totalAmount,
          discount_amount: totals.discountAmount || null,
          tax_amount: totals.tax || null,
          grand_total: totals.grandTotal,
          paid_amount: totals.paid,
          due_amount: totals.due,
          payment_method: paymentMethod,
          status,
          items,
          created_at: invoiceDate,
        };
        await dispatch(createInvoice(payload)).unwrap();
        dispatch(showToast({ type: "success", message: "Invoice created successfully!" }));
      }
      navigate("/invoices");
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

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteInvoice(Number(id))).unwrap();
      dispatch(showToast({ type: "success", message: "Invoice deleted successfully!" }));
      navigate("/invoices");
    } catch (err: any) {
      console.error("Failed to delete invoice:", err);
      dispatch(showToast({ type: "error", message: err?.message || "Failed to delete invoice." }));
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleReset = () => {
    setInvoiceNumber("");
    setCustomerId(null);
    setEmployeeId(null);
    setPaymentMethod("cash");
    setStatus("pending");
    setPaidAmount(0);
    setTaxAmount(0);
    setExtraDiscount(0);
    setRows([makeEmptyRow()]);
    setTouched(false);
    dispatch(clearInvoiceStatus());
    setInvoiceDate(new Date().toISOString().split('T')[0]);
    if (!isEdit) {
      generateInvoiceNumber();
    }
  };

  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/invoices")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
            title="Back to Invoices"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Invoice" : "Create New Invoice"}
            </h1>
            <p className="text-xs text-gray-400">
              {isEdit
                ? `Updating invoice record for ID: #${id}`
                : "Add line items, customer, and payment details for a new sale."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isEdit && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <FaTrash className="text-[10px]" /> Delete Invoice
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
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

      {/* MAIN FORM CARD */}
      <form
        onSubmit={handleSave}
        className="w-full bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden"
      >
        <div className="p-5 sm:p-6 space-y-6">
          {/* SECTION 1: INVOICE HEADER */}
          <div className="space-y-4">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-semibold text-gray-900">Invoice Details</h2>
              <p className="text-xs text-gray-400">
                Invoice number, customer/employee association, and payment status.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Invoice Number */}
              {/* Invoice Number */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaFileInvoiceDollar className="text-gray-400" /> Invoice Number{" "}
                    <span className="text-red-500">*</span>
                  </span>
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    onBlur={() => setTouched(true)}
                    className={inputClass(nameErr)}
                    placeholder="INV-20250115-001"
                    disabled={isEdit}  // ✅ Read-only in edit mode
                  />
                  {/* ❌ Button REMOVED */}
                </div>
                {nameErr && (
                  <p className="mt-1 text-xs text-red-500 font-medium">
                    Invoice number is required.
                  </p>
                )}
              </div>

              {/* Employee */}
              {/* <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaUserTie className="text-gray-400" /> Employee{" "}
                    <span className="text-red-500">*</span>
                  </span>
                </label>
                <select
                  value={employeeId ?? ""}
                  onChange={(e) => setEmployeeId(e.target.value ? Number(e.target.value) : null)}
                  onBlur={() => setTouched(true)}
                  className={inputClass(employeeErr)}
                >
                  <option value="">Select Employee...</option>
                  {employees.map((e: any) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
                {employeeErr && (
                  <p className="mt-1 text-xs text-red-500 font-medium">Employee is required.</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaUser className="text-gray-400" /> Customer
                  </span>
                </label>
                <select
                  value={customerId ?? ""}
                  onChange={(e) => setCustomerId(e.target.value ? Number(e.target.value) : null)}
                  className={inputClass()}
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div> */}


              {/* Employee - SearchableSelect */}
              <SearchableSelect
                label="Employee"
                options={employees.map((e: any) => ({ id: e.id, name: e.name }))}
                value={employeeId ?? ""}
                onChange={(val) => setEmployeeId(val === "" ? null : val)}
                placeholder="-- Select Employee --"
                required={true}
                error={employeeErr}
                errorMessage="Please select an employee."
                icon={<FaUserTie className="text-gray-400 text-[10px]" />}
              />

              {/* Customer - SearchableSelect */}
              <SearchableSelect
                label="Customer"
                options={customers.map((c: any) => ({ id: c.id, name: c.name }))}
                value={customerId ?? ""}
                onChange={(val) => setCustomerId(val === "" ? null : val)}
                placeholder="-- Select Customer --"
                required={false}
                icon={<FaUser className="text-gray-400 text-[10px]" />}
              />

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaMoneyBillWave className="text-gray-400" /> Payment Method
                  </span>
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={`${inputClass()} capitalize`}
                >
                  {PAYMENT_METHOD_OPTIONS.map((m) => (
                    <option key={m} value={m} className="capitalize">
                      {m.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaToggleOn className="text-gray-400" /> Status
                  </span>
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={`${inputClass()} capitalize`}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s} className="capitalize">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Paid Amount */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Paid Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value === "" ? "" : Number(e.target.value))}
                  className={inputClass()}
                  placeholder="0.00"
                />
              </div>

              {/* Invoice Date - Manual Input */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaCalendarAlt className="text-gray-400" /> Invoice Date
                  </span>
                </label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className={inputClass()}
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: LINE ITEMS (EXCEL-LIKE GRID) */}
          <div className="space-y-3">
            <div className="border-b border-gray-100 pb-2 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  Line Items
                  {isEdit && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-500 text-[10px] font-medium normal-case">
                      <FaLock className="text-[9px]" /> Read-only for now
                    </span>
                  )}
                </h2>
                <p className="text-xs text-gray-400">
                  Pick a product per row — quantity, price, and discount calculate the line total live.
                </p>
              </div>
              {!isEdit && (
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 text-xs font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer"
                >
                  <FaPlus className="text-[10px]" /> Add Row
                </button>
              )}
            </div>

            {isEdit && (
              <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-700">
                Line items shown below come from the saved invoice. The update endpoint doesn't
                support editing items yet — only invoice header fields (customer, status, payment,
                paid amount) are saved when you hit Update.
              </div>
            )}

            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/70 border-b border-gray-200 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-2 px-3 w-10">#</th>
                      <th className="py-2 px-3 min-w-[220px]">Product</th>
                      <th className="py-2 px-3 w-24">Qty</th>
                      <th className="py-2 px-3 w-28">Unit Price</th>
                      <th className="py-2 px-3 w-24">Disc %</th>
                      <th className="py-2 px-3 w-28">Manual Disc.</th>
                      <th className="py-2 px-3 w-32 text-right">Line Total</th>
                      {!isEdit && <th className="py-2 px-3 w-10"></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {isEdit ? (
                      selectedInvoiceWithItems && selectedInvoiceWithItems.items.length > 0 ? (
                        selectedInvoiceWithItems.items.map((it, idx) => {
                          const prod = products.find((p) => p.id === it.product_id);
                          return (
                            <tr key={it.id} className="text-xs text-gray-700 bg-gray-50/30">
                              <td className="py-2 px-3 text-gray-400">{idx + 1}</td>
                              <td className="py-2 px-3 font-medium text-gray-800">
                                {prod?.name || `Product #${it.product_id}`}
                              </td>
                              <td className="py-2 px-3">{it.quantity}</td>
                              <td className="py-2 px-3">Rs. {toNum(it.unit_price).toLocaleString()}</td>
                              <td className="py-2 px-3">
                                {it.discount_percentage ? `${toNum(it.discount_percentage)}%` : "—"}
                              </td>
                              <td className="py-2 px-3">
                                {it.manual_discount ? `Rs. ${toNum(it.manual_discount).toLocaleString()}` : "—"}
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-gray-900">
                                Rs. {toNum(it.subtotal).toLocaleString()}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-gray-400 text-xs">
                            No line items found for this invoice.
                          </td>
                        </tr>
                      )
                    ) : rows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400 text-xs">
                          No line items yet. Click "Add Row" to start adding products.
                        </td>
                      </tr>
                    ) : (
                      rows.map((row, idx) => {
                        const { subtotal } = computeLine(row);
                        const usedElsewhere = rows
                          .filter((r) => r.key !== row.key && r.product_id !== null)
                          .map((r) => r.product_id as number);
                        return (
                          <tr key={row.key} className="text-xs text-gray-700 hover:bg-gray-50/60">
                            <td className="py-1 px-3 text-gray-400">{idx + 1}</td>
                            <td className="py-1 px-2">
                              <ProductPicker
                                products={products}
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
                                  updateRow(
                                    row.key,
                                    "quantity",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                  )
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
                                  updateRow(
                                    row.key,
                                    "unit_price",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                  )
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
                                  updateRow(
                                    row.key,
                                    "discount_percentage",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                  )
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
                                  updateRow(
                                    row.key,
                                    "manual_discount",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                  )
                                }
                                disabled={row.discount_percentage !== ""}
                                className={`${cellInputClass} disabled:opacity-40`}
                              />
                            </td>
                            <td className="py-1 px-3 text-right font-semibold text-gray-900">
                              Rs. {subtotal.toLocaleString()}
                            </td>
                            <td className="py-1 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => removeRow(row.key)}
                                title="Remove row"
                                className="text-gray-400 hover:text-red-600 transition-all cursor-pointer"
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

              {!isEdit && (
                <button
                  type="button"
                  onClick={addRow}
                  className="w-full py-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-gray-500 hover:text-orange-600 hover:bg-orange-50/50 border-t border-gray-100 transition-all cursor-pointer"
                >
                  <FaBoxOpen className="text-[10px]" /> Add Another Line Item
                </button>
              )}
            </div>
          </div>

          {/* SECTION 3: SUMMARY */}
          <div className="space-y-4">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-semibold text-gray-900">Totals & Adjustments</h2>
              <p className="text-xs text-gray-400">
                Extra discount and tax apply on top of the calculated line-item totals.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Extra Discount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={extraDiscount}
                    onChange={(e) =>
                      setExtraDiscount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className={inputClass()}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Tax Amount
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

              <div className="bg-gray-50/60 rounded-xl border border-gray-100 p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-gray-500">
                  <span>Items Subtotal</span>
                  <span className="font-medium text-gray-700">
                    Rs. {totals.totalAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-gray-500">
                  <span>Total Discount</span>
                  <span className="font-medium text-red-500">
                    − Rs. {totals.discountAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-gray-500">
                  <span>Tax</span>
                  <span className="font-medium text-gray-700">
                    + Rs. {totals.tax.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-gray-200 text-gray-900">
                  <span className="font-bold">Grand Total</span>
                  <span className="font-bold">Rs. {totals.grandTotal.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-gray-500">
                  <span>Paid</span>
                  <span className="font-medium text-emerald-600">
                    Rs. {totals.paid.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={totals.due > 0 ? "text-red-500 font-semibold" : "text-gray-500"}>
                    {totals.due > 0 ? "Due" : "Change / Overpaid"}
                  </span>
                  <span className={totals.due > 0 ? "text-red-500 font-bold" : "text-gray-700 font-medium"}>
                    Rs. {Math.abs(totals.due).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Invoice"
        itemName={invoiceNumber}
        message={`Are you sure you want to delete invoice "${invoiceNumber}"? This action cannot be undone.`}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default Invoice_Create_Update;