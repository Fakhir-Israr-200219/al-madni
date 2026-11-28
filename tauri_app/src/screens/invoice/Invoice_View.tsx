
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
    fetchInvoiceWithItems,
    clearSelectedInvoice,
    InvoiceWithItemsResponseDto
} from "../../app/Slices/invoiceSlice";
import { fetchAllProducts } from "../../app/Slices/productSlice";
import { FaArrowLeft, FaPrint, FaSpinner, FaTimes } from "react-icons/fa";
import { showToast } from "../../app/Slices/toastSlice";
import InvoicePrintable, { PaperSize } from "./InvoicePrintable";
import html2canvas from "html2canvas-pro";
import { invoke } from "@tauri-apps/api/core";
import jsPDF from "jspdf";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
import { createPortal } from "react-dom";   // Create_Update mein already hai
import { capturePages } from "../../utils/capturePages";

const Invoice_View: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();

    const { selectedInvoiceWithItems, loading, error } = useSelector(
        (state: RootState) => state.invoice
    );

    const { products } = useSelector((state: RootState) => state.product);

    const [paperSize, setPaperSize] = useState<PaperSize>("a4");

    // Print States
    const [batchInvoices, setBatchInvoices] = useState<InvoiceWithItemsResponseDto[] | null>(null);
    const [showPrintModal, setShowPrintModal] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [printingId, setPrintingId] = useState<number | null>(null);

    const printBatchRef = useRef<HTMLDivElement>(null);

    const location = useLocation();
    const cameFromEdit = location.state?.fromEdit === true;

    // Fetch invoice
    useEffect(() => {
        if (id) {
            const invoiceId = Number(id);

            dispatch(fetchInvoiceWithItems(invoiceId))
                .unwrap()
                .catch((err) => {
                    dispatch(showToast({
                        type: "error",
                        message: `Failed to load invoice: ${err}`
                    }));
                });
        }

        if (products.length === 0) {
            dispatch(fetchAllProducts());
        }

        return () => {
            dispatch(clearSelectedInvoice());
        };
    }, [dispatch, id, products.length]);

    // Auto-pick paper size
    useEffect(() => {
        if (selectedInvoiceWithItems) {
            setPaperSize(selectedInvoiceWithItems.items.length > 8 ? "a4" : "a5");
        }
    }, [selectedInvoiceWithItems]);

    // Load merged invoices for Main Invoice Preview
    useEffect(() => {
        if (!selectedInvoiceWithItems) return;

        let isMounted = true;

        const loadMergedInvoices = async () => {
            try {
                const batch: any = await invoke("get_print_batch_command", {
                    invoiceId: selectedInvoiceWithItems.id,
                });

                if (isMounted && batch?.invoices?.length > 0) {
                    setBatchInvoices(batch.invoices);
                    setPaperSize(batch.suggested_paper_size || "a4");
                }
            } catch (err) {
                console.warn("Failed to load merged invoices:", err);
            }
        };

        setBatchInvoices(null);
        loadMergedInvoices();

        return () => {
            isMounted = false;
        };
    }, [selectedInvoiceWithItems?.id]);

    // Print Data Fetch
    const handlePrintClick = async () => {
        if (!selectedInvoiceWithItems) return;

        setPrintingId(selectedInvoiceWithItems.id);

        try {
            const batch: any = await invoke("get_print_batch_command", {
                invoiceId: selectedInvoiceWithItems.id,
            });

            if (!batch || !batch.invoices || batch.invoices.length === 0) {
                throw new Error("No invoices found for this customer on this date.");
            }

            setBatchInvoices(batch.invoices);
            setPaperSize(batch.suggested_paper_size || "a4");
            setShowPrintModal(true);

        } catch (err: any) {
            dispatch(showToast({
                type: "error",
                message: err || "Failed to load print data"
            }));
        } finally {
            setPrintingId(null);
        }
    };

    // Execute Action (Print / Save PDF)

    const executeAction = async () => {
        if (!printBatchRef.current) return;
        setIsProcessing(true);

        try {
            const pageImages = await capturePages(printBatchRef.current);

            let printSuccess = false;
            try {
                await invoke("print_invoice_direct", {
                    payload: { printer_name: null, paper_size: paperSize, pages: pageImages },
                });
                printSuccess = true;
                dispatch(showToast({ type: "success", message: `${pageImages.length} page(s) printed successfully!` }));
            } catch (printErr) {
                console.warn("Printer unavailable. Saving PDF instead...", printErr);
            }

            if (!printSuccess) {
                const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: paperSize });
                const pdfW = pdf.internal.pageSize.getWidth();
                const pdfH = pdf.internal.pageSize.getHeight();

                pageImages.forEach((img, i) => {
                    if (i > 0) pdf.addPage(paperSize, "portrait");
                    pdf.addImage(img, "PNG", 0, 0, pdfW, pdfH);
                });

                const customerName = batchInvoices?.[0]?.customer_name || "Walkin";
                const datePart = new Date(batchInvoices?.[0]?.created_at || new Date())
                    .toISOString()
                    .slice(0, 10);
                const safeName = `${customerName.replace(/[^a-zA-Z0-9]/g, "_")}-${datePart}.pdf`;

                const path = await save({
                    defaultPath: safeName,
                    filters: [{ name: "PDF", extensions: ["pdf"] }],
                });

                if (path) {
                    await writeFile(path, new Uint8Array(pdf.output("arraybuffer")));
                    dispatch(showToast({ type: "success", message: `PDF saved! (${pageImages.length} pages)` }));
                }
            }

            setShowPrintModal(false);
        } catch (err: any) {
            console.error("Print/PDF Error:", err);
            dispatch(showToast({ type: "error", message: err?.message || "Failed to process. Please try again." }));
        } finally {
            setIsProcessing(false);
        }
    };


    if (loading) {
        return <div className="p-10 text-center animate-pulse">Loading...</div>;
    }

    if (error) {
        return <div className="p-10 text-center text-red-500">Error: {error}</div>;
    }

    if (!selectedInvoiceWithItems) {
        return <div className="p-10 text-center">Invoice not found.</div>;
    }

    return (
        <div className="min-h-screen bg-main-bg p-4 print:p-0 print:bg-white transition-colors duration-300">

            {/* Toolbar */}
            <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between print:hidden">

                <button
                    onClick={() => navigate(cameFromEdit ? `/invoices/edit/${id}` : "/invoices")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 text-xs font-semibold transition-all"
                >
                    <FaArrowLeft className="text-[10px]" /> Back
                </button>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handlePrintClick}
                        disabled={isProcessing || printingId === selectedInvoiceWithItems.id}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-all"
                    >
                        {isProcessing || printingId === selectedInvoiceWithItems.id
                            ? <FaSpinner className="animate-spin" />
                            : <FaPrint />
                        }

                        {isProcessing || printingId === selectedInvoiceWithItems.id
                            ? "Loading..."
                            : "Print / Save PDF"
                        }
                    </button>
                </div>
            </div>

            {/* Main Invoice Preview */}
            <div className="mx-auto print:mx-0 print:w-full">
                <div className="print-invoice-wrapper shadow-lg bg-white mx-auto w-fit">

                    <InvoicePrintable
                        invoices={
                            batchInvoices?.length
                                ? batchInvoices
                                : [selectedInvoiceWithItems]
                        }
                        products={products}
                        paperSize={paperSize}
                    />

                </div>
            </div>

            {/* PRINT PREVIEW MODAL */}
            {showPrintModal && batchInvoices && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm print:hidden">

                    <div className="bg-card-bg w-full max-w-5xl rounded-xl shadow-2xl border border-border-col flex flex-col max-h-[90vh]">

                        <div className="px-5 py-3 border-b border-border-col flex justify-between bg-main-bg/50 rounded-t-xl">

                            <h2 className="font-bold text-text-main flex items-center gap-2">
                                <FaPrint className="text-orange-500" />
                                Print Preview ({batchInvoices.length} Invoices Merged)
                            </h2>

                            <button
                                onClick={() => setShowPrintModal(false)}
                                className="text-text-muted hover:text-red-500"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <div className="px-5 py-3 border-b border-border-col flex justify-center gap-4 bg-card-bg">

                            <div className="text-center">
                                <p className="text-sm font-bold text-text-main">
                                    Automatic Print Layout
                                </p>

                                <p className="text-xs text-text-muted mt-1">
                                    {batchInvoices.length > 1
                                        ? "A4 Paper · Merged Invoices"
                                        : "Automatic A4 / A5 Selection"}
                                </p>

                            </div>
                        </div>

                        <div className="flex-1 overflow-auto p-6 bg-gray-200 dark:bg-slate-900 flex justify-center">

                            <div className="origin-top transform scale-[0.6] md:scale-[0.8] transition-transform bg-white shadow-xl">

                                <div>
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
                                {isProcessing
                                    ? "Processing..."
                                    : "Confirm & Print / Save PDF"
                                }
                            </button>

                        </div>
                    </div>
                </div>
            )}
            {showPrintModal && batchInvoices &&
                createPortal(
                    <div
                        aria-hidden
                        style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}
                    >
                        <div ref={printBatchRef}>
                            <InvoicePrintable invoices={batchInvoices} products={products} paperSize={paperSize} />
                        </div>
                    </div>,
                    document.body
                )}

        </div>
    );
};

export default Invoice_View;
