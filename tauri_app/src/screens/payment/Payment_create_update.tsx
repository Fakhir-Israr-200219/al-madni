import React, { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
    recordPayment,
    updatePayment,
    fetchAllPayments,
    fetchPaymentById,
    clearPaymentStatus,
    deletePayment,
    PAYMENT_METHODS,
    CreatePaymentDto,
    UpdatePaymentDto,
} from "../../app/Slices/paymentSlice";
import { fetchAllInvoices } from "../../app/Slices/invoiceSlice";
import { fetchAllCustomers } from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice";
import { showToast } from "../../app/Slices/toastSlice";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import SearchableSelect from "../../components/SearchableSelect";
import {
    FaArrowLeft,
    FaCheck,
    FaRedo,
    FaTrash,
    FaMoneyBillWave,
    FaCalendarAlt,
    FaFileInvoiceDollar,
    FaUser,
    FaUserTie,
    FaStickyNote,
    FaLock,
} from "react-icons/fa";

const toNum = (val: unknown): number => {
    const n = typeof val === "string" ? parseFloat(val) : Number(val);
    return Number.isFinite(n) ? n : 0;
};

const formatMethod = (m: string) =>
    m ? m.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "";

const Payment_Create_Update: React.FC = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();
    const { id } = useParams();
    const isEdit = Boolean(id);

    const { payments, selectedPayment, loading } = useSelector(
        (state: RootState) => state.payment
    );
    const { invoices } = useSelector((state: RootState) => state.invoice);
    const { customers } = useSelector((state: RootState) => state.customer);
    const { employees } = useSelector((state: RootState) => state.employee);

    // Form State
    const [invoiceId, setInvoiceId] = useState<number | "">("");
    const [customerId, setCustomerId] = useState<number | "">("");
    const [employeeId, setEmployeeId] = useState<number | "">("");
    const [amount, setAmount] = useState<number | "">("");
    const [paymentMethod, setPaymentMethod] = useState<string>("cash");
    const [paymentDate, setPaymentDate] = useState<string>(() =>
        new Date().toISOString().split("T")[0]
    );
    const [note, setNote] = useState<string>("");

    const [touched, setTouched] = useState<boolean>(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Load reference data + existing payment
    useEffect(() => {
        dispatch(fetchAllInvoices(undefined));
        dispatch(fetchAllCustomers());
        dispatch(fetchAllEmployees());
        dispatch(fetchAllPayments(undefined));

        if (isEdit && id) {
            dispatch(fetchPaymentById(Number(id)));
        }
    }, [dispatch, id, isEdit]);

    // Pre-fill on edit
    useEffect(() => {
        if (isEdit && selectedPayment && selectedPayment.id === Number(id)) {
            setInvoiceId(selectedPayment.invoice_id);
            setCustomerId(selectedPayment.customer_id ?? "");
            setEmployeeId(selectedPayment.employee_id);
            setAmount(toNum(selectedPayment.amount));
            setPaymentMethod(selectedPayment.payment_method);
            setPaymentDate(selectedPayment.payment_date);
            setNote(selectedPayment.note || "");
        }
    }, [isEdit, id, selectedPayment]);

    // Selected invoice → auto-fill customer + employee
    useEffect(() => {
        if (isEdit) return; // edit mode mein change nahi
        if (invoiceId === "") return;
        const inv = invoices.find((i) => i.id === Number(invoiceId));
        if (inv) {
            setCustomerId(inv.customer_id ?? "");
            setEmployeeId(inv.employee_id);
            // Auto-fill remaining due as amount (user edit kar sakta hai)
            const due = toNum(inv.due_amount);
            if (due > 0 && amount === "") {
                setAmount(due);
            }
        }
    }, [invoiceId, invoices, isEdit]);

    const invoiceErr = touched && invoiceId === "";
    const employeeErr = touched && employeeId === "";
    const amountErr = touched && (amount === "" || Number(amount) <= 0);

    const inputClass = (err?: boolean) =>
        `w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${err
            ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
            : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
        }`;

    const handleSave = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        setTouched(true);

        if (invoiceId === "" || employeeId === "" || amount === "" || Number(amount) <= 0) {
            return;
        }

        try {
            if (isEdit && id) {
                const payload: UpdatePaymentDto = {
                    id: Number(id),
                    amount: Number(amount),
                    payment_method: paymentMethod,
                    payment_date: paymentDate,
                    note: note.trim() || null,
                };
                await dispatch(updatePayment(payload)).unwrap();
                dispatch(showToast({ type: "success", message: "Payment updated successfully!" }));
            } else {
                const payload: CreatePaymentDto = {
                    invoice_id: Number(invoiceId),
                    customer_id: customerId === "" ? null : Number(customerId),
                    employee_id: Number(employeeId),
                    amount: Number(amount),
                    payment_method: paymentMethod,
                    payment_date: paymentDate,
                    note: note.trim() || null,
                };
                await dispatch(recordPayment(payload)).unwrap();
                dispatch(showToast({ type: "success", message: "Payment recorded successfully!" }));
            }
            navigate("/payments");
        } catch (err: any) {
            console.error("Failed to save payment:", err);
            dispatch(
                showToast({
                    type: "error",
                    message: err?.message || "Failed to save payment. Please try again.",
                })
            );
        }
    };

    const handleDelete = async () => {
        if (!id) return;
        setIsDeleting(true);
        try {
            await dispatch(
                deletePayment({
                    id: Number(id),
                    invoice_id: selectedPayment?.invoice_id,
                })
            ).unwrap();
            dispatch(showToast({ type: "success", message: "Payment deleted successfully!" }));
            navigate("/payments");
        } catch (err: any) {
            console.error("Failed to delete payment:", err);
            dispatch(showToast({ type: "error", message: err?.message || "Failed to delete payment." }));
        } finally {
            setIsDeleting(false);
            setShowDeleteModal(false);
        }
    };

    const handleReset = () => {
        if (isEdit && selectedPayment) {
            setInvoiceId(selectedPayment.invoice_id);
            setCustomerId(selectedPayment.customer_id ?? "");
            setEmployeeId(selectedPayment.employee_id);
            setAmount(toNum(selectedPayment.amount));
            setPaymentMethod(selectedPayment.payment_method);
            setPaymentDate(selectedPayment.payment_date);
            setNote(selectedPayment.note || "");
        } else {
            setInvoiceId("");
            setCustomerId("");
            setEmployeeId("");
            setAmount("");
            setPaymentMethod("cash");
            setPaymentDate(new Date().toISOString().split("T")[0]);
            setNote("");
        }
        setTouched(false);
        dispatch(clearPaymentStatus());
    };

    // Invoice lookup — label in select
    const invoiceOptions = invoices.map((i) => ({
        id: i.id,
        name: `${i.invoice_number} — ${i.customer_name || "Walk-in"} (Due: Rs. ${toNum(i.due_amount).toLocaleString()})`,
    }));

    return (
        <div className="w-full space-y-5 pb-12">
            {/* HEADER BAR */}
            <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/payments")}
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
                        title="Back to Payments"
                    >
                        <FaArrowLeft className="text-xs" />
                    </button>
                    <div>
                        <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
                            {isEdit ? "Edit Payment" : "Record New Payment"}
                        </h1>
                        <p className="text-xs text-gray-400">
                            {isEdit
                                ? `Updating payment record for ID: #${id}`
                                : "Record an invoice payment with amount, method, and date."}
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
                            <FaTrash className="text-[10px]" /> Delete Payment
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
                        {isEdit ? "Update Payment" : "Save Payment"}
                    </button>
                </div>
            </div>

            {/* MAIN FORM CARD */}
            <form
                onSubmit={handleSave}
                className="w-full bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden"
            >
                <div className="p-5 sm:p-6 space-y-6">
                    {/* SECTION 1: ASSOCIATIONS */}
                    <div className="space-y-4">
                        <div className="border-b border-gray-100 pb-2">
                            <h2 className="text-sm font-semibold text-gray-900">Payment Associations</h2>
                            <p className="text-xs text-gray-400">
                                Which invoice is this payment for, and who received it.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Invoice — locked in edit mode */}
                            {/* Invoice — locked in edit mode */}
                            <div>
                                {isEdit ? (
                                    <>
                                        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                                            <span className="flex items-center gap-1.5">
                                                <FaFileInvoiceDollar className="text-gray-400" /> Invoice{" "}
                                                <span className="text-red-500">*</span>
                                                <FaLock className="text-gray-300 text-[10px] ml-1" />
                                            </span>
                                        </label>
                                        <input
                                            type="text"
                                            value={
                                                selectedPayment?.invoice_number
                                                    ? `${selectedPayment.invoice_number} — ${selectedPayment.customer_name || "Walk-in"}`
                                                    : `#${invoiceId}`
                                            }
                                            disabled
                                            className={`${inputClass()} bg-gray-100 cursor-not-allowed`}
                                        />
                                    </>
                                ) : (
                                    <SearchableSelect
                                        label="Invoice"
                                        options={invoiceOptions}
                                        value={invoiceId}
                                        onChange={(val) => setInvoiceId(val)}
                                        placeholder="-- Select Invoice --"
                                        required
                                        error={invoiceErr}
                                        errorMessage="Invoice is required."
                                        icon={<FaFileInvoiceDollar className="text-gray-400 text-[10px]" />}
                                    />
                                )}
                            </div>

                            {/* Customer — auto-filled, editable */}
                            <SearchableSelect
                                label="Customer"
                                options={customers.map((c: any) => ({ id: c.id, name: c.name }))}
                                value={customerId}
                                onChange={setCustomerId}
                                placeholder="-- Walk-in Customer --"
                                required={false}
                                icon={<FaUser className="text-gray-400 text-[10px]" />}
                            />

                            {/* Employee */}
                            <SearchableSelect
                                label="Employee"
                                options={employees.map((e: any) => ({ id: e.id, name: e.name }))}
                                value={employeeId}
                                onChange={setEmployeeId}
                                placeholder="-- Select Employee --"
                                required
                                error={employeeErr}
                                errorMessage="Employee is required."
                                icon={<FaUserTie className="text-gray-400 text-[10px]" />}
                            />
                        </div>
                    </div>

                    {/* SECTION 2: PAYMENT DETAILS */}
                    <div className="space-y-4">
                        <div className="border-b border-gray-100 pb-2">
                            <h2 className="text-sm font-semibold text-gray-900">Payment Details</h2>
                            <p className="text-xs text-gray-400">
                                Amount received, method used, and the actual payment date.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                                    value={amount}
                                    onChange={(e) =>
                                        setAmount(e.target.value === "" ? "" : Number(e.target.value))
                                    }
                                    onBlur={() => setTouched(true)}
                                    className={inputClass(amountErr)}
                                    placeholder="0.00"
                                />
                                {amountErr && (
                                    <p className="mt-1 text-xs text-red-500 font-medium">
                                        Amount must be greater than 0.
                                    </p>
                                )}
                            </div>

                            {/* Method */}
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                                    <span className="flex items-center gap-1.5">
                                        <FaMoneyBillWave className="text-gray-400" /> Payment Method
                                    </span>
                                </label>
                                <select
                                    value={paymentMethod}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                    className={`${inputClass()} capitalize cursor-pointer`}
                                >
                                    {PAYMENT_METHODS.map((m) => (
                                        <option key={m} value={m} className="capitalize">
                                            {formatMethod(m)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Payment Date */}
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                                    <span className="flex items-center gap-1.5">
                                        <FaCalendarAlt className="text-gray-400" /> Payment Date
                                    </span>
                                </label>
                                <input
                                    type="date"
                                    value={paymentDate}
                                    onChange={(e) => setPaymentDate(e.target.value)}
                                    className={`${inputClass()} cursor-pointer`}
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
                                rows={3}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                className={`${inputClass()} resize-none`}
                                placeholder="Optional — e.g. advance payment, cheque #1234, bank transfer reference..."
                            />
                        </div>
                    </div>

                    {/* INFO BANNER (create mode) */}
                    {!isEdit && (
                        <div className="px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-700">
                            💡 <strong>Tip:</strong> Payments are usually recorded from the invoice edit screen
                            (PaymentsCard → "Record Payment"). This page is for direct recording when you already
                            know the invoice.
                        </div>
                    )}
                </div>
            </form>

            {/* DELETE MODAL */}
            <ConfirmDeleteModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                title="Delete Payment"
                itemName={`Rs. ${toNum(amount).toLocaleString()}`}
                message={`Are you sure you want to delete this payment of Rs. ${toNum(amount).toLocaleString()}? This action cannot be undone and will recalculate the invoice status.`}
                isDeleting={isDeleting}
            />
        </div>
    );
};

export default Payment_Create_Update;