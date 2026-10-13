import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
    createCredit,
    updateCredit,
    deleteCredit,
    fetchAllCreditsWithDetails,
    getCreditById,
} from "../../app/Slices/creditSlice";
import { fetchAllCustomers } from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice";
import { fetchAllInvoices } from "../../app/Slices/invoiceSlice";
import { showToast } from "../../app/Slices/toastSlice";
import {
    FaArrowLeft,
    FaCheck,
    FaRedo,
    FaUser,
    FaUserTie,
    FaFileInvoiceDollar,
    FaMoneyBillWave,
    FaBalanceScale,
    FaHandHoldingUsd,
    FaTrashAlt,
} from "react-icons/fa";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import SearchableSelect from "../../components/SearchableSelect";

const Credit_Create_Update = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();
    const { id } = useParams();
    const isEdit = Boolean(id);

    const { credits } = useSelector((state: RootState) => state.credit);
    const { customers } = useSelector((state: RootState) => state.customer);
    const { employees } = useSelector((state: RootState) => state.employee);
    const { invoices } = useSelector((state: RootState) => state.invoice);

    // Form Inputs State
    const [customerId, setCustomerId] = useState<number | "">("");
    const [employeeId, setEmployeeId] = useState<number | "">("");
    const [invoiceId, setInvoiceId] = useState<number | "">("");
    const [totalInvoiceAmount, setTotalInvoiceAmount] = useState<string>("");
    const [balance, setBalance] = useState<string>("");
    const [currentPaidAmount, setCurrentPaidAmount] = useState<string>("");

    const [touched, setTouched] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Delete Confirmation Modal State
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Load dropdowns if empty
    useEffect(() => {
        if (customers.length === 0) dispatch(fetchAllCustomers());
        if (employees.length === 0) dispatch(fetchAllEmployees(undefined));
        if (invoices.length === 0) dispatch(fetchAllInvoices());
    }, [dispatch, customers.length, employees.length, invoices.length]);

    // Pre-fill form on Edit Mode
    useEffect(() => {
        if (isEdit && id) {
            const existing = credits.find((c) => c.id === Number(id));
            if (existing) {
                setCustomerId(existing.customer_id ?? "");
                setEmployeeId(existing.employee_id);
                setInvoiceId(existing.invoice_id);
                setTotalInvoiceAmount(String(existing.total_invoice_amount));
                setBalance(String(existing.balance));
                setCurrentPaidAmount(String(existing.current_paid_amount));
            } else {
                dispatch(getCreditById(Number(id)))
                    .unwrap()
                    .then((credit) => {
                        if (credit) {
                            setCustomerId(credit.customer_id ?? "");
                            setEmployeeId(credit.employee_id);
                            setInvoiceId(credit.invoice_id);
                            setTotalInvoiceAmount(String(credit.total_invoice_amount));
                            setBalance(String(credit.balance));
                            setCurrentPaidAmount(String(credit.current_paid_amount));
                        }
                    })
                    .catch(() => {
                        dispatch(fetchAllCreditsWithDetails());
                    });
            }
        }
    }, [id, isEdit, credits, dispatch]);

    const employeeErr = touched && employeeId === "";
    const invoiceErr = touched && invoiceId === "";
    const totalErr = touched && (!totalInvoiceAmount || Number(totalInvoiceAmount) < 0);
    const balanceErr = touched && (balance === "" || Number(balance) < 0);
    const paidErr = touched && (currentPaidAmount === "" || Number(currentPaidAmount) < 0);

    const inputClass = (err?: boolean) =>
        `w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${err
            ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
            : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
        }`;

    // SAVE / UPDATE
    const handleSave = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        setTouched(true);

        if (
            employeeId === "" ||
            invoiceId === "" ||
            !totalInvoiceAmount ||
            balance === "" ||
            currentPaidAmount === "" ||
            isSubmitting
        ) {
            dispatch(
                showToast({
                    type: "error",
                    message: "Please fill in all required fields correctly.",
                })
            );
            return;
        }

        const payload = {
            customer_id: customerId === "" ? null : Number(customerId),
            employee_id: Number(employeeId),
            invoice_id: Number(invoiceId),
            total_invoice_amount: Number(totalInvoiceAmount),
            balance: Number(balance),
            current_paid_amount: Number(currentPaidAmount),
        };

        setIsSubmitting(true);

        try {
            if (isEdit && id) {
                // UpdateCreditDto: sirf ye fields
                await dispatch(
                    updateCredit({
                        id: Number(id),
                        customer_id: payload.customer_id,
                        employee_id: payload.employee_id,
                        balance: payload.balance,
                        current_paid_amount: payload.current_paid_amount,
                    })
                ).unwrap();
                dispatch(
                    showToast({
                        type: "success",
                        message: "Credit updated successfully!",
                    })
                );
            } else {
                await dispatch(createCredit(payload)).unwrap();
                dispatch(
                    showToast({
                        type: "success",
                        message: "Credit created successfully!",
                    })
                );
            }

            navigate("/credits");
        } catch (error: any) {
            console.error("Failed to save credit:", error);
            dispatch(
                showToast({
                    type: "error",
                    message: error?.message || "Failed to save credit. Please try again.",
                })
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // DELETE
    const handleDelete = async () => {
        if (!id) return;
        setIsDeleting(true);
        try {
            await dispatch(deleteCredit(Number(id))).unwrap();
            dispatch(
                showToast({
                    type: "success",
                    message: "Credit deleted successfully!",
                })
            );
            navigate("/credits");
        } catch (error: any) {
            console.error("Failed to delete credit:", error);
            dispatch(
                showToast({
                    type: "error",
                    message: error?.message || "Failed to delete credit.",
                })
            );
        } finally {
            setIsDeleting(false);
            setShowDeleteModal(false);
        }
    };

    const handleReset = () => {
        setCustomerId("");
        setEmployeeId("");
        setInvoiceId("");
        setTotalInvoiceAmount("");
        setBalance("");
        setCurrentPaidAmount("");
        setTouched(false);
    };

    return (
        <div className="w-full space-y-5 pb-12">
            {/* TOP HEADER BAR */}
            <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/credits")}
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
                        title="Back to Credits"
                    >
                        <FaArrowLeft className="text-xs" />
                    </button>
                    <div>
                        <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
                            {isEdit ? "Edit Credit" : "Create New Credit"}
                        </h1>
                        <p className="text-xs text-gray-400">
                            {isEdit
                                ? `Updating credit record for ID: #${id}`
                                : "Record a new credit against an invoice"}
                        </p>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                    {isEdit && (
                        <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => setShowDeleteModal(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                            <FaTrashAlt className="text-[10px]" /> Delete Credit
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                        <FaRedo className="text-[10px]" /> Reset
                    </button>

                    <button
                        type="button"
                        onClick={() => handleSave()}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                        <FaCheck className="text-[10px]" />
                        {isSubmitting
                            ? "Saving..."
                            : isEdit
                                ? "Update Credit"
                                : "Save Credit"}
                    </button>
                </div>
            </div>

            {/* MAIN FORM CARD */}
            <form
                onSubmit={handleSave}
                className="w-full bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden"
            >
                <div className="p-5 sm:p-6 space-y-5">
                    <div className="border-b border-gray-100 pb-3">
                        <h2 className="text-sm font-semibold text-gray-900">
                            Credit & Invoice Details
                        </h2>
                        <p className="text-xs text-gray-400">
                            Link a customer, employee and invoice, then set the amount and balance.
                        </p>
                    </div>

                    {/* 3 COLUMNS GRID LAYOUT */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {/* Field 1: Customer (optional) */}
                        <div>
                            <SearchableSelect
                                label="Customer"
                                options={customers.map((c) => ({ id: c.id, name: c.name }))}
                                value={customerId}
                                onChange={(val) => setCustomerId(val === "" ? "" : val)}
                                placeholder="-- Walk-in (No Customer) --"
                                required={false}
                                icon={<FaUser className="text-gray-400 text-[10px]" />}
                            />
                        </div>

                        {/* Field 2: Employee */}
                        <div>
                            <SearchableSelect
                                label="Employee"
                                options={employees.map((e) => ({ id: e.id, name: e.name }))}
                                value={employeeId}
                                onChange={(val) => setEmployeeId(val === "" ? "" : val)}
                                placeholder="-- Select Employee --"
                                required={true}
                                icon={<FaUserTie className="text-gray-400 text-[10px]" />}
                            />
                            {employeeErr && (
                                <p className="mt-1 text-xs text-red-500 font-medium">
                                    Employee is required.
                                </p>
                            )}
                        </div>

                        {/* Field 3: Invoice */}
                        <div>
                            <SearchableSelect
                                label="Invoice"
                                options={invoices.map((inv) => ({
                                    id: inv.id,
                                    name: inv.invoice_number,
                                }))}
                                value={invoiceId}
                                onChange={(val) => setInvoiceId(val === "" ? "" : val)}
                                placeholder="-- Select Invoice --"
                                required={true}
                                icon={<FaFileInvoiceDollar className="text-gray-400 text-[10px]" />}
                            />
                            {invoiceErr && (
                                <p className="mt-1 text-xs text-red-500 font-medium">
                                    Invoice is required.
                                </p>
                            )}
                        </div>

                        {/* Field 4: Total Invoice Amount */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                                <span className="flex items-center gap-1.5">
                                    <FaMoneyBillWave className="text-gray-400" /> Total Invoice Amount{" "}
                                    <span className="text-red-500">*</span>
                                </span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={totalInvoiceAmount}
                                onChange={(e) => setTotalInvoiceAmount(e.target.value)}
                                onBlur={() => setTouched(true)}
                                className={inputClass(totalErr)}
                                placeholder="e.g. 5000.00"
                                disabled={isEdit}
                            />
                            {totalErr && (
                                <p className="mt-1 text-xs text-red-500 font-medium">
                                    Valid amount is required.
                                </p>
                            )}
                        </div>

                        {/* Field 5: Balance */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                                <span className="flex items-center gap-1.5">
                                    <FaBalanceScale className="text-gray-400" /> Balance{" "}
                                    <span className="text-red-500">*</span>
                                </span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={balance}
                                onChange={(e) => setBalance(e.target.value)}
                                onBlur={() => setTouched(true)}
                                className={inputClass(balanceErr)}
                                placeholder="e.g. 3000.00"
                            />
                            {balanceErr && (
                                <p className="mt-1 text-xs text-red-500 font-medium">
                                    Valid balance is required.
                                </p>
                            )}
                        </div>

                        {/* Field 6: Current Paid Amount */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                                <span className="flex items-center gap-1.5">
                                    <FaHandHoldingUsd className="text-gray-400" /> Current Paid Amount{" "}
                                    <span className="text-red-500">*</span>
                                </span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={currentPaidAmount}
                                onChange={(e) => setCurrentPaidAmount(e.target.value)}
                                onBlur={() => setTouched(true)}
                                className={inputClass(paidErr)}
                                placeholder="e.g. 2000.00"
                            />
                            {paidErr && (
                                <p className="mt-1 text-xs text-red-500 font-medium">
                                    Valid paid amount is required.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </form>

            {/* CONFIRM DELETE MODAL */}
            <ConfirmDeleteModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                title="Delete Credit"
                itemName={`Credit #${id}`}
                message={`Are you sure you want to delete this credit record? This action cannot be undone.`}
                isDeleting={isDeleting}
            />
        </div>
    );
};

export default Credit_Create_Update;