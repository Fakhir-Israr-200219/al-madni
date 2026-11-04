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
import { verifyPin } from "../app/Slices/settingSlice";
import { showToast } from "../app/Slices/toastSlice";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import VerifyPinModal from "./VerifyPinModal";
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

// ✅ Theme Method Badges
const methodBadge = (method: string) => {
  switch (method.toLowerCase()) {
    case "cash":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50";
    case "bank":
      return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900/50";
    case "card":
      return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-900/50";
    case "easypaisa":
      return "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900/50";
    case "jazzcash":
      return "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/50";
    case "cheque":
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/50";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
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
  onShowPin: (action: "save" | "delete") => void;
  triggerSaveAfterPin: boolean;
  onSaveSuccess: () => void;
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
  onShowPin,
  triggerSaveAfterPin,
  onSaveSuccess,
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

  // ✅ Auto-Trigger Save after PIN verification
  useEffect(() => {
    if (triggerSaveAfterPin && isOpen) {
      executeSave();
      onSaveSuccess(); // Reset trigger
    }
  }, [triggerSaveAfterPin, isOpen]);

  if (!isOpen) return null;

  const maxAllowed = isEdit && payment ? remainingDue + toNum(payment.amount) : remainingDue;
  const exceedsDue = maxAllowed > 0 && amount !== "" && Number(amount) > maxAllowed + 0.005;
  const amountErr = touched && (amount === "" || Number(amount) <= 0 || exceedsDue);

  // ✅ Actual Save Logic
  // ✅ Actual Save Logic
  const executeSave = async () => {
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
        // ✅ Safety check: Agar employeeId null hai toh yahan aane hi na dein
        if (!employeeId) {
          dispatch(showToast({ type: "error", message: "Employee is required." }));
          return;
        }

        const payload: CreatePaymentDto = {
          invoice_id: invoiceId,
          customer_id: customerId,
          employee_id: Number(employeeId), // ✅ Force number cast karein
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

  // ✅ Handle Save Intercept (Always ask PIN for both Create & Update)
  const handleSave = (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (amount === "" || Number(amount) <= 0) return;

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

    // ✅ Show PIN Modal for both Create and Update
    onShowPin("save");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* ✅ Modal Card - Theme Applied */}
      <div className="relative w-full max-w-md bg-card-bg rounded-xl shadow-2xl border border-border-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3 border-b border-border-col flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-main">
              {isEdit ? "Edit Payment" : "Record Payment"}
            </h3>
            <p className="text-[11px] text-text-muted">
              {isEdit ? "Update the payment details." : "Enter payment received against this invoice."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-gray-100 dark:hover:bg-slate-700 transition-all cursor-pointer"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              <span className="flex items-center gap-1.5">
                <FaMoneyBillWave className="text-text-muted" /> Amount{" "}
                <span className="text-red-500">*</span>
              </span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={maxAllowed > 0 ? maxAllowed : undefined}
              value={amount}
              onChange={(e) =>
                setAmount(e.target.value === "" ? "" : Number(e.target.value))
              }
              onBlur={() => setTouched(true)}
              autoFocus
              className={`w-full px-3.5 py-2 text-xs text-text-main bg-input-bg rounded-lg border transition-all outline-none placeholder:text-text-muted ${amountErr
                  ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  : "border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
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
                <p className="mt-1 text-[10px] text-text-muted">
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
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 text-xs text-text-main bg-input-bg rounded-lg border border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none capitalize cursor-pointer transition-all"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m} className="capitalize">
                    {formatMethod(m)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaCalendarAlt className="text-text-muted" /> Date
                </span>
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 text-xs text-text-main bg-input-bg rounded-lg border border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none cursor-pointer transition-all"
                style={{ colorScheme: "light" }}
              />
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              <span className="flex items-center gap-1.5">
                <FaStickyNote className="text-text-muted" /> Note
              </span>
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 text-xs text-text-main bg-input-bg rounded-lg border border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none resize-none placeholder:text-text-muted transition-all"
              placeholder="Optional — advance, cheque #, reference..."
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-col">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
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
  const { settings } = useSelector((state: RootState) => state.setting);

  const [showModal, setShowModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentResponseDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PaymentResponseDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ✅ PIN Verification States
  const [showPinModal, setShowPinModal] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [pinAction, setPinAction] = useState<"save" | "delete">("save");
  const [triggerSaveAfterPin, setTriggerSaveAfterPin] = useState(false);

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

  // ✅ DELETE Interception
  const handleDeleteConfirm = () => {
    const hasPaymentPin = settings["payment_edit_pin"] && settings["payment_edit_pin"].trim() !== "";
    setDeleteTarget(null);

    if (hasPaymentPin) {
      setPinAction("delete");
      setShowPinModal(true);
    } else {
      executeDelete();
    }
  };

  const executeDelete = async () => {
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

  // ✅ PIN Verification Handler
  const handleVerifyPin = async (pin: string) => {
    setIsVerifying(true);
    try {
      const isValid = await dispatch(
        verifyPin({ pinType: "payment_edit_pin", enteredPin: pin })
      ).unwrap();

      if (isValid) {
        dispatch(showToast({ type: "success", message: "PIN verified successfully!" }));
        setShowPinModal(false);

        if (pinAction === "delete") {
          await executeDelete();
        } else {
          // Trigger save in modal
          setTriggerSaveAfterPin(true);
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

  return (
    <>
      {/* ✅ Main Card */}
      <div className="bg-card-bg rounded-xl border border-border-col shadow-xs overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border-col flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text-main flex items-center gap-2">
              <FaCreditCard className="text-orange-500 text-xs" /> Payments
            </h2>
            <p className="text-[11px] text-text-muted">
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
        <div className="grid grid-cols-3 divide-x divide-border-col border-b border-border-col bg-main-bg/30">
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Total</p>
            <p className="text-sm font-bold text-text-main mt-0.5">Rs. {summary.total.toLocaleString()}</p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold text-emerald-500 uppercase tracking-wider">Paid</p>
            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">Rs. {summary.paid.toLocaleString()}</p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wider">Balance</p>
            <p className="text-sm font-bold text-red-500 dark:text-red-400 mt-0.5">Rs. {summary.balance.toLocaleString()}</p>
          </div>
        </div>

        {/* Status row */}
        <div className="px-4 py-2 border-b border-border-col flex items-center justify-between bg-card-bg">
          <span className="text-[11px] text-text-muted">
            {invoicePayments.length} payment{invoicePayments.length !== 1 && "s"} recorded
          </span>
          {summary.status === "paid" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50">
              <FaCheckCircle className="text-[9px]" /> PAID
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/50">
              <FaExclamationTriangle className="text-[9px]" /> PARTIAL
            </span>
          )}
        </div>

        {/* Payments table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-main-bg/50 border-b border-border-col text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                <th className="py-2 px-3 w-12">#</th>
                <th className="py-2 px-3 w-32">Date</th>
                <th className="py-2 px-3 w-32">Amount</th>
                <th className="py-2 px-3 w-28">Method</th>
                <th className="py-2 px-3">Note</th>
                <th className="py-2 px-3 w-24 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-col text-xs text-text-main">
              {loading && invoicePayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-text-muted">
                    <FaSpinner className="inline animate-spin mr-2 text-xs" />
                    Loading payments...
                  </td>
                </tr>
              ) : invoicePayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-text-muted">
                    <div className="space-y-1">
                      <FaMoneyBillWave className="text-2xl text-text-muted/50 mx-auto" />
                      <p className="font-semibold text-text-main text-xs">No payments yet</p>
                      <p className="text-[11px]">Click "Record Payment" to add the first instalment.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                invoicePayments.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-gray-100 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="py-2 px-3 text-text-muted">{idx + 1}</td>
                    <td className="py-2 px-3 text-[11px] text-text-muted">
                      {new Date(p.payment_date).toLocaleDateString()}
                    </td>
                    <td className="py-2 px-3 font-semibold text-text-main">
                      Rs. {toNum(p.amount).toLocaleString()}
                    </td>
                    <td className="py-2 px-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold capitalize border ${methodBadge(p.payment_method)}`}>
                        {formatMethod(p.payment_method)}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-[11px] text-text-muted max-w-[180px] truncate" title={p.note || ""}>
                      {p.note || "—"}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 transition-all cursor-pointer text-[10px] font-semibold dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/40"
                          title="Edit Payment"
                        >
                          <FaEdit className="text-[9px]" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-red-600 bg-red-50 hover:bg-red-100 transition-all cursor-pointer text-[10px] font-semibold dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40"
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
        onShowPin={(action) => {
          setPinAction(action);
          setShowPinModal(true);
        }}
        triggerSaveAfterPin={triggerSaveAfterPin}
        onSaveSuccess={() => setTriggerSaveAfterPin(false)}
      />

      {/* Delete Confirm */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Payment"
        itemName={deleteTarget ? `Rs. ${toNum(deleteTarget.amount).toLocaleString()}` : ""}
        message={`Are you sure you want to delete this payment of Rs. ${toNum(deleteTarget?.amount).toLocaleString()}? Invoice status will be recalculated automatically.`}
        isDeleting={isDeleting}
      />

      {/* ✅ PIN VERIFICATION MODAL */}
      <VerifyPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onVerify={handleVerifyPin}
        isVerifying={isVerifying}
      />
    </>
  );
};

export default PaymentsCard;