// Invoice_View.tsx
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
    fetchInvoiceWithItems,
    clearSelectedInvoice,
} from "../../app/Slices/invoiceSlice";
import { fetchAllProducts } from "../../app/Slices/productSlice";
import {
    FaArrowLeft,
    FaPrint,
    FaFileDownload,
    FaExpand,
    FaCompress,
} from "react-icons/fa";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { showToast } from "../../app/Slices/toastSlice";

const toNum = (val: unknown): number => {
    const n = typeof val === "string" ? parseFloat(val) : Number(val);
    return Number.isFinite(n) ? n : 0;
};

type PaperSize = "a4" | "a5";

const Invoice_View: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();
    const invoiceRef = useRef<HTMLDivElement>(null);
    const [searchParams] = useSearchParams();

    const { selectedInvoiceWithItems, loading, error } = useSelector(
        (state: RootState) => state.invoice
    );
    const { products } = useSelector((state: RootState) => state.product);

    const [paperSize, setPaperSize] = useState<PaperSize>("a4");
    const autoDownload = searchParams.get("download") === "true";

    // Fetch invoice when component mounts
    useEffect(() => {
        if (id) {
            const invoiceId = Number(id);
            console.log('🔍 Fetching invoice with ID:', invoiceId);

            dispatch(fetchInvoiceWithItems(invoiceId))
                .unwrap()
                .then((data) => {
                    console.log('✅ Invoice loaded successfully:', data);
                })
                .catch((err) => {
                    console.error('❌ Failed to load invoice:', err);
                    dispatch(showToast({
                        type: 'error',
                        message: `Failed to load invoice: ${err}`
                    }));
                });
        } else {
            console.warn('⚠️ No invoice ID provided');
        }

        // Load products for product names
        if (products.length === 0) {
            dispatch(fetchAllProducts());
        }

        return () => {
            dispatch(clearSelectedInvoice());
        };
    }, [dispatch, id, products.length]);

    // Auto-download PDF when invoice loads and download=true
    useEffect(() => {
        if (!loading && selectedInvoiceWithItems && autoDownload) {
            console.log('📥 Auto-downloading PDF...');
            const timer = setTimeout(() => {
                handleDownloadPDF();
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [loading, selectedInvoiceWithItems, autoDownload]);

    const handlePrint = () => {
        window.print();
    };

    const handleDownloadPDF = async () => {
        if (!invoiceRef.current || !selectedInvoiceWithItems) {
            console.warn('⚠️ No invoice ref or data for PDF');
            return;
        }

        try {
            console.log('📄 Generating PDF for:', selectedInvoiceWithItems.invoice_number);

            const canvas = await html2canvas(invoiceRef.current, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: "#ffffff",
                width: invoiceRef.current.scrollWidth,
                height: invoiceRef.current.scrollHeight,
            });

            const imgData = canvas.toDataURL("image/png");
            const format = paperSize === "a4" ? "a4" : "a5";

            const pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: format,
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;

            const ratio = pdfWidth / imgWidth;
            const scaledHeight = imgHeight * ratio;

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

            const fileName = `invoice-${selectedInvoiceWithItems.invoice_number || id}.pdf`;
            pdf.save(fileName);

            console.log('✅ PDF downloaded:', fileName);
            dispatch(showToast({
                type: 'success',
                message: 'PDF downloaded successfully!'
            }));

        } catch (err) {
            console.error("❌ PDF generation failed:", err);
            dispatch(showToast({
                type: 'error',
                message: 'PDF generation failed. Please try again.'
            }));
        }
    };

    // Loading state
    if (loading) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <div className="text-gray-500 text-sm animate-pulse">Invoice load ho raha hai...</div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center flex-col gap-4">
                <div className="text-red-500 text-sm font-medium">❌ Error: {error}</div>
                <div className="text-xs text-gray-400">Invoice ID: {id}</div>
                <button
                    onClick={() => navigate("/invoices")}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 transition"
                >
                    Back to Invoices
                </button>
            </div>
        );
    }

    // No data state
    if (!selectedInvoiceWithItems) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center flex-col gap-4">
                <div className="text-gray-500 text-sm">
                    🧾 Invoice #{id} not found.
                </div>
                <div className="text-xs text-gray-400">
                    Check console for more details.
                </div>
                <button
                    onClick={() => navigate("/invoices")}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 transition"
                >
                    Back to Invoices
                </button>
            </div>
        );
    }

    const inv = selectedInvoiceWithItems;

    const grandTotal = toNum(inv.grand_total);
    const paidAmount = toNum(inv.paid_amount);
    const dueAmount = toNum(inv.due_amount);
    const totalAmount = toNum(inv.total_amount);
    const discountAmount = toNum(inv.discount_amount);
    const taxAmount = toNum(inv.tax_amount);

    const paperClasses = {
        a4: "w-[210mm] min-h-[297mm]",
        a5: "w-[148mm] min-h-[210mm]",
    };

    const statusColors: Record<string, string> = {
        paid: "bg-emerald-100 text-emerald-700 border-emerald-200",
        pending: "bg-amber-100 text-amber-700 border-amber-200",
        partial: "bg-blue-100 text-blue-700 border-blue-200",
        cancelled: "bg-red-100 text-red-700 border-red-200",
        refunded: "bg-purple-100 text-purple-700 border-purple-200",
    };

    return (
        <div className="min-h-screen bg-gray-100 p-4 print:p-0 print:bg-white">
            {/* Toolbar - hidden in print */}
            <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between print:hidden">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-white hover:bg-gray-50 text-xs font-semibold transition-all cursor-pointer"
                >
                    <FaArrowLeft className="text-[10px]" /> Back
                </button>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setPaperSize(paperSize === "a4" ? "a5" : "a4")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-white hover:bg-gray-50 text-xs font-semibold transition-all cursor-pointer"
                    >
                        {paperSize === "a4" ? <FaCompress className="text-[10px]" /> : <FaExpand className="text-[10px]" />}
                        {paperSize.toUpperCase()}
                    </button>

                    <button
                        type="button"
                        onClick={handlePrint}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-white hover:bg-gray-50 text-xs font-semibold transition-all cursor-pointer"
                    >
                        <FaPrint className="text-[10px]" /> Print
                    </button>

                    <button
                        type="button"
                        onClick={handleDownloadPDF}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                    >
                        <FaFileDownload className="text-[10px]" /> Download PDF
                    </button>
                </div>
            </div>

            {/* Invoice Paper */}
            <div className="mx-auto print:mx-0 print:w-full">
                <div
                    ref={invoiceRef}
                    className={`bg-white shadow-lg mx-auto p-8 print:p-6 print:shadow-none ${paperClasses[paperSize]} transition-all duration-300 origin-top`}
                >
                    {/* ===== HEADER ===== */}
                    <div className="flex items-start justify-between border-b-2 border-orange-500 pb-4 mb-6">
                        <div>
                            <h1 className="text-3xl font-black text-gray-900 tracking-tight print:text-2xl">
                                INVOICE
                            </h1>
                            <p className="text-sm text-gray-500 mt-1 font-mono">
                                #{inv.invoice_number}
                            </p>
                        </div>
                        <div className="text-right space-y-1">
                            <span
                                className={`inline-block px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wide border ${statusColors[inv.status] || "bg-gray-100 text-gray-600 border-gray-200"
                                    }`}
                            >
                                {inv.status}
                            </span>
                            <p className="text-xs text-gray-500 mt-1">
                                {new Date(inv.created_at).toLocaleDateString("en-GB", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                })}
                            </p>
                        </div>
                    </div>

                    {/* ===== BILLING INFO ===== */}
                    <div className="grid grid-cols-2 gap-6 mb-8 text-xs">
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                Billed To
                            </p>
                            <p className="font-bold text-gray-900 text-sm">
                                {inv.customer_name || "Walk-in Customer"}
                            </p>
                            <p className="text-gray-500">Customer ID: {inv.customer_id ?? "N/A"}</p>
                        </div>

                        <div className="text-right space-y-1">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                Invoice Details
                            </p>
                            <p className="text-gray-700">
                                <span className="font-semibold text-gray-900">Employee:</span>{" "}
                                {inv.employee_name || "—"}
                            </p>
                            <p className="text-gray-700 capitalize">
                                <span className="font-semibold text-gray-900">Payment:</span>{" "}
                                {inv.payment_method.replace("_", " ")}
                            </p>
                            <p className="text-gray-700">
                                <span className="font-semibold text-gray-900">Invoice ID:</span> #{inv.id}
                            </p>
                        </div>
                    </div>

                    {/* ===== ITEMS TABLE ===== */}
                    <div className="mb-8">
                        <table className="w-full text-[11px] border-collapse">
                            <thead>
                                <tr className="bg-gray-50 border-y border-gray-200">
                                    <th className="text-left py-2 px-2 font-bold text-gray-700 w-8">#</th>
                                    <th className="text-left py-2 px-2 font-bold text-gray-700">Product</th>
                                    <th className="text-right py-2 px-2 font-bold text-gray-700 w-16">Qty</th>
                                    <th className="text-right py-2 px-2 font-bold text-gray-700 w-24">Unit Price</th>
                                    <th className="text-right py-2 px-2 font-bold text-gray-700 w-24">Discount</th>
                                    <th className="text-right py-2 px-2 font-bold text-gray-700 w-28">Line Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {inv.items && inv.items.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-4 text-center text-gray-400">
                                            No items found.
                                        </td>
                                    </tr>
                                ) : (
                                    inv.items.map((item, idx) => {
                                        const prod = products.find((p) => p.id === item.product_id);
                                        const unitPrice = toNum(item.unit_price);
                                        const subtotal = toNum(item.subtotal);
                                        const discText = item.discount_percentage
                                            ? `${toNum(item.discount_percentage)}%`
                                            : item.manual_discount
                                                ? `Rs. ${toNum(item.manual_discount).toLocaleString()}`
                                                : "—";

                                        return (
                                            <tr key={item.id} className="text-gray-800">
                                                <td className="py-2 px-2 text-gray-400">{idx + 1}</td>
                                                <td className="py-2 px-2 font-medium">
                                                    {prod?.name || `Product #${item.product_id}`}
                                                </td>
                                                <td className="py-2 px-2 text-right">{item.quantity}</td>
                                                <td className="py-2 px-2 text-right">
                                                    Rs. {unitPrice.toLocaleString()}
                                                </td>
                                                <td className="py-2 px-2 text-right text-gray-500">{discText}</td>
                                                <td className="py-2 px-2 text-right font-bold text-gray-900">
                                                    Rs. {subtotal.toLocaleString()}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* ===== TOTALS ===== */}
                    <div className="border-t-2 border-gray-100 pt-4">
                        <div className="ml-auto w-full sm:w-2/3 md:w-1/2 space-y-2 text-xs">
                            <div className="flex justify-between text-gray-600">
                                <span className="font-medium">Items Subtotal</span>
                                <span>Rs. {totalAmount.toLocaleString()}</span>
                            </div>

                            {discountAmount > 0 && (
                                <div className="flex justify-between text-red-500">
                                    <span className="font-medium">Total Discount</span>
                                    <span>− Rs. {discountAmount.toLocaleString()}</span>
                                </div>
                            )}

                            {taxAmount > 0 && (
                                <div className="flex justify-between text-gray-600">
                                    <span className="font-medium">Tax</span>
                                    <span>+ Rs. {taxAmount.toLocaleString()}</span>
                                </div>
                            )}

                            <div className="flex justify-between text-base font-black text-gray-900 border-t border-gray-200 pt-2 mt-2">
                                <span>Grand Total</span>
                                <span>Rs. {grandTotal.toLocaleString()}</span>
                            </div>

                            <div className="flex justify-between text-emerald-600 font-semibold">
                                <span>Paid Amount</span>
                                <span>Rs. {paidAmount.toLocaleString()}</span>
                            </div>

                            <div
                                className={`flex justify-between font-bold ${dueAmount > 0 ? "text-red-500" : "text-gray-700"
                                    }`}
                            >
                                <span>{dueAmount > 0 ? "Due Amount" : "Change / Overpaid"}</span>
                                <span>Rs. {Math.abs(dueAmount).toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    {/* ===== FOOTER ===== */}
                    <div className="mt-12 pt-4 border-t border-gray-200 text-center">
                        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">
                            Thank you for your business!
                        </p>
                        <p className="text-[9px] text-gray-300 mt-1">
                            This is a computer-generated invoice and does not require a signature.
                        </p>
                    </div>
                </div>
            </div>

            {/* Print-specific styles */}
            <style>{`
        @media print {
          @page {
            size: ${paperSize};
            margin: 0;
          }
          body {
            background: white;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
        </div>
    );
};

export default Invoice_View;