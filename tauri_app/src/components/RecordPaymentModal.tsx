import React, { useState, useEffect, useMemo, FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../app/store";
import {
  fetchPaymentsByInvoiceId,
  deletePayment,
  clearInvoicePayments,
  recordPayment,
  updatePayment,
  CreatePaymentDto,
  UpdatePaymentDto,
  PaymentResponseDto,
  PAYMENT_METHODS,
} from "../app/Slices/paymentSlice";
import { showToast } from "../app/Slices/toastSlice";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaMoneyBillWave,
  FaCalendarAlt,
  FaStickyNote,
  FaSpinner,
  FaCreditCard,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimes,
  FaSave,
} from "react-icons/fa";

// =====================================================
// Helpers
// =====================================================
const toNum = (val: unknown): number => {
  const n = typeof val === "string" ? parseFloat(val) : Number(val);
  return Number.isFinite(n) ? n : 0;
};

const formatMethod = (m: string) =>
  m ? m.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "";

const methodBadge = (method: string) => {
  switch (method.toLowerCase()) {
    case "cash":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "bank":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "card":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "easypaisa":
      return "bg-green-50 text-green-700 border-green-200";
    case "jazzcash":
      return "bg-red-50 text-red-700 border-red-200";
    case "cheque":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

// =====================================================
// Types
// =====================================================
interface PaymentsCardProps {
  invoiceId: number;
  invoiceGrandTotal: number | string | null | undefined;
  customerId: number | null;
  employeeId: number | null;
}

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoiceId: number;
  customerId: number | null;
  employeeId: number | null;
  remainingDue: number;
  payment?: PaymentResponseDto | null;
}

// =====================================================
// Sub-component: RecordPaymentModal (internal)
// =====================================================
const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  invoiceId,
  customerId,
  employeeId,
  remainingDue,
  payment = null,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const { loading } = useSelector((state: RootState) => state.payment);

  const isEdit = Boolean(payment);

  const [amount, setAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [note, setNote] = useState<string>("");
  const [touched, setTouched] = useState(false);

  // Reset / prefill on open
  useEffect(() => {
    if (!isOpen) return;
    if (isEdit && payment) {
      setAmount(toNum(payment.amount));
      setPaymentMethod(payment.payment_method);
      setPaymentDate(payment.payment_date);
      setNote(payment.note || "");
    } else {
      setAmount(remainingDue > 0 ? remainingDue : "");
      setPaymentMethod("cash");
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setNote("");
    }
    setTouched(false);
  }, [isOpen, isEdit, payment, remainingDue]);

  // Escape close
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // ✅ NEW: max allowed amount (edit mode mein original amount add)
  const maxAllowed =
    isEdit && payment
      ? remainingDue + toNum(payment.amount)
      : remainingDue;

  const exceedsDue =
    maxAllowed > 0 &&
    amount !== "" &&
    Number(amount) > maxAllowed + 0.005; // float tolerance

  const amountErr =
    touched && (amount === "" || Number(amount) <= 0 || exceedsDue);

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (amount === "" || Number(amount) <= 0) return;

    // ✅ NEW: Overpayment block
    if (maxAllowed > 0 && Number(amount) > maxAllowed + 0.005) {
      dispatch(
        showToast({
          type: "error",
          message: `Amount cannot exceed Rs. ${maxAllowed.toLocaleString()}.`,
        })
      );
      return;
    }

    if (!employeeId || employeeId <= 0) {
      dispatch(showToast({ type: "error", message: "Employee is required." }));
      return;
    }

    try {
      if (isEdit && payment) {
        const payload: UpdatePaymentDto = {
          id: payment.id,
          amount: Number(amount),
          payment_method: paymentMethod,
          payment_date: paymentDate,
          note: note.trim() || null,
        };
        await dispatch(updatePayment(payload)).unwrap();
        dispatch(showToast({ type: "success", message: "Payment updated!" }));
      } else {
        const payload: CreatePaymentDto = {
          invoice_id: invoiceId,
          customer_id: customerId,
          employee_id: employeeId,
          amount: Number(amount),
          payment_method: paymentMethod,
          payment_date: paymentDate,
          note: note.trim() || null,
        };
        await dispatch(recordPayment(payload)).unwrap();
        dispatch(showToast({ type: "success", message: "Payment recorded!" }));
      }
      onClose();
    } catch (err: any) {
      dispatch(
        showToast({ type: "error", message: err?.message || "Failed to save payment." })
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              {isEdit ? "Edit Payment" : "Record Payment"}
            </h3>
            <p className="text-[11px] text-gray-400">
              {isEdit ? "Update the payment details." : "Enter payment received against this invoice."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              <span className="flex items-center gap-1.5">
                <FaMoneyBillWave className="text-gray-400" /> Amount{" "}
                <span className="text-red-500">*</span>
              </span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={maxAllowed > 0 ? maxAllowed : undefined}   // ✅ NEW: HTML max
              value={amount}
              onChange={(e) =>
                setAmount(e.target.value === "" ? "" : Number(e.target.value))
              }
              onBlur={() => setTouched(true)}
              autoFocus
              className={`w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all focus:bg-white outline-none ${amountErr
                  ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                }`}
              placeholder="0.00"
            />
            {amountErr ? (
              <p className="mt-1 text-xs text-red-500 font-medium">
                {exceedsDue
                  ? `Amount cannot exceed Rs. ${maxAllowed.toLocaleString()}.`
                  : "Amount must be greater than 0."}
              </p>
            ) : (
              maxAllowed > 0 && (
                <p className="mt-1 text-[10px] text-gray-400">
                  {isEdit
                    ? `Max allowed: Rs. ${maxAllowed.toLocaleString()}`
                    : `Remaining due: Rs. ${maxAllowed.toLocaleString()}`}
                </p>
              )
            )}
          </div>

          {/* Method + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border border-gray-200 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none capitalize cursor-pointer"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m} className="capitalize">
                    {formatMethod(m)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaCalendarAlt className="text-gray-400" /> Date
                </span>
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border border-gray-200 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none cursor-pointer"
                style={{ colorScheme: "light" }}
              />
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              <span className="flex items-center gap-1.5">
                <FaStickyNote className="text-gray-400" /> Note
              </span>
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border border-gray-200 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none resize-none"
              placeholder="Optional — advance, cheque #, reference..."
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-white hover:bg-gray-50 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || amountErr}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <FaSpinner className="text-[10px] animate-spin" />
              ) : (
                <FaSave className="text-[10px]" />
              )}
              {loading ? "Saving..." : isEdit ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// =====================================================
// Main Component: PaymentsCard
// =====================================================
const PaymentsCard: React.FC<PaymentsCardProps> = ({
  invoiceId,
  invoiceGrandTotal,
  customerId,
  employeeId,
}) => {
  const dispatch = useDispatch<AppDispatch>();

  const { invoicePayments, loading } = useSelector(
    (state: RootState) => state.payment
  );

  const [showModal, setShowModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentResponseDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PaymentResponseDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch payments
  useEffect(() => {
    if (invoiceId > 0) {
      dispatch(fetchPaymentsByInvoiceId(invoiceId));
    }
    return () => {
      dispatch(clearInvoicePayments());
    };
  }, [dispatch, invoiceId]);

  // Summary
  const summary = useMemo(() => {
    const total = toNum(invoiceGrandTotal);
    const paid = invoicePayments.reduce((s, p) => s + toNum(p.amount), 0);
    const balance = Math.max(total - paid, 0);
    const overpaid = Math.max(paid - total, 0);
    const status =
      paid >= total && total > 0 ? "paid" : paid > 0 ? "partial" : "partial";
    return { total, paid, balance, overpaid, status };
  }, [invoicePayments, invoiceGrandTotal]);

  const openRecord = () => {
    setEditingPayment(null);
    setShowModal(true);
  };

  const openEdit = (p: PaymentResponseDto) => {
    setEditingPayment(p);
    setShowModal(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await dispatch(
        deletePayment({ id: deleteTarget.id, invoice_id: invoiceId })
      ).unwrap();
      dispatch(showToast({ type: "success", message: "Payment deleted." }));
      setDeleteTarget(null);
    } catch (err: any) {
      dispatch(
        showToast({ type: "error", message: err?.message || "Failed to delete payment." })
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <FaCreditCard className="text-orange-500 text-xs" /> Payments
            </h2>
            <p className="text-[11px] text-gray-400">
              Instalments recorded against this invoice.
            </p>
          </div>

          <button
            type="button"
            onClick={openRecord}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaPlus className="text-[10px]" /> Record Payment
          </button>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100 bg-gray-50/40">
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
              Total
            </p>
            <p className="text-sm font-bold text-gray-900 mt-0.5">
              Rs. {summary.total.toLocaleString()}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold text-emerald-500 uppercase tracking-wider">
              Paid
            </p>
            <p className="text-sm font-bold text-emerald-600 mt-0.5">
              Rs. {summary.paid.toLocaleString()}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wider">
              Balance
            </p>
            <p className="text-sm font-bold text-red-500 mt-0.5">
              Rs. {summary.balance.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Status row */}
        <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between bg-white">
          <span className="text-[11px] text-gray-500">
            {invoicePayments.length} payment{invoicePayments.length !== 1 && "s"} recorded
          </span>
          {summary.status === "paid" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <FaCheckCircle className="text-[9px]" /> PAID
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
              <FaExclamationTriangle className="text-[9px]" /> PARTIAL
            </span>
          )}
        </div>

        {/* Payments table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/60 border-b border-gray-100 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                <th className="py-2 px-3 w-12">#</th>
                <th className="py-2 px-3 w-32">Date</th>
                <th className="py-2 px-3 w-32">Amount</th>
                <th className="py-2 px-3 w-28">Method</th>
                <th className="py-2 px-3">Note</th>
                <th className="py-2 px-3 w-24 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {loading && invoicePayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-400">
                    <FaSpinner className="inline animate-spin mr-2 text-xs" />
                    Loading payments...
                  </td>
                </tr>
              ) : invoicePayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    <div className="space-y-1">
                      <FaMoneyBillWave className="text-2xl text-gray-300 mx-auto" />
                      <p className="font-semibold text-gray-700 text-xs">No payments yet</p>
                      <p className="text-[11px]">
                        Click "Record Payment" to add the first instalment.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                invoicePayments.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-2 px-3 text-gray-400">{idx + 1}</td>
                    <td className="py-2 px-3 text-[11px] text-gray-600">
                      {new Date(p.payment_date).toLocaleDateString()}
                    </td>
                    <td className="py-2 px-3 font-semibold text-gray-900">
                      Rs. {toNum(p.amount).toLocaleString()}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold capitalize border ${methodBadge(
                          p.payment_method
                        )}`}
                      >
                        {formatMethod(p.payment_method)}
                      </span>
                    </td>
                    <td
                      className="py-2 px-3 text-[11px] text-gray-500 max-w-[180px] truncate"
                      title={p.note || ""}
                    >
                      {p.note || "—"}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 transition-all cursor-pointer text-[10px] font-semibold"
                          title="Edit Payment"
                        >
                          <FaEdit className="text-[9px]" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-red-600 bg-red-50 hover:bg-red-100 transition-all cursor-pointer text-[10px] font-semibold"
                          title="Delete Payment"
                        >
                          <FaTrash className="text-[9px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <RecordPaymentModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingPayment(null);
        }}
        invoiceId={invoiceId}
        customerId={customerId}
        employeeId={employeeId}
        remainingDue={summary.balance}
        payment={editingPayment}
      />

      {/* Delete Confirm */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Payment"
        itemName={deleteTarget ? `Rs. ${toNum(deleteTarget.amount).toLocaleString()}` : ""}
        message={`Are you sure you want to delete this payment of Rs. ${toNum(
          deleteTarget?.amount
        ).toLocaleString()}? Invoice status will be recalculated automatically.`}
        isDeleting={isDeleting}
      />
    </>
  );
};

export default PaymentsCard;