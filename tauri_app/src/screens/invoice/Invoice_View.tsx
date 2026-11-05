import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import { fetchInvoiceWithItems, clearSelectedInvoice } from "../../app/Slices/invoiceSlice";
import { fetchAllProducts } from "../../app/Slices/productSlice";
import { FaArrowLeft, FaPrint, FaFileDownload, FaExpand, FaCompress, FaSpinner } from "react-icons/fa";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { showToast } from "../../app/Slices/toastSlice";
import InvoicePrintable, { PaperSize } from "./InvoicePrintable";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";


const sanitizeForFilename = (val: string) =>
    val.trim().replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "Invoice";

const buildInvoiceFileName = (invoice: any) => {
    const namePart = sanitizeForFilename(invoice.customer_name || "Walkin");
    const datePart = new Date(invoice.created_at).toISOString().slice(0, 10); // YYYY-MM-DD
    return `${namePart}-${datePart}.pdf`;
};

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
    const [isDownloading, setIsDownloading] = useState<boolean>(false);
    const autoDownload = searchParams.get("download") === "true";
    const location = useLocation();
    const cameFromEdit = location.state?.fromEdit === true;
    // Fetch invoice when component mounts
    useEffect(() => {
        if (id) {
            const invoiceId = Number(id);
            dispatch(fetchInvoiceWithItems(invoiceId))
                .unwrap()
                .catch((err) => {
                    dispatch(showToast({ type: "error", message: `Failed to load invoice: ${err}` }));
                });
        }

        if (products.length === 0) {
            dispatch(fetchAllProducts());
        }

        return () => {
            dispatch(clearSelectedInvoice());
        };
    }, [dispatch, id, products.length]);

    // Auto-pick a sensible default paper size once the invoice loads (user can still toggle)
    useEffect(() => {
        if (selectedInvoiceWithItems) {
            setPaperSize(selectedInvoiceWithItems.items.length > 8 ? "a4" : "a5");
        }
    }, [selectedInvoiceWithItems]);

    // Auto-download PDF when invoice loads and download=true
    useEffect(() => {
        if (!loading && selectedInvoiceWithItems && autoDownload) {
            const timer = setTimeout(() => {
                handleDownloadPDF();
            }, 1500);
            return () => clearTimeout(timer);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading, selectedInvoiceWithItems, autoDownload]);

    const handlePrint = () => {
        window.print();
    };

    const handleDownloadPDF = async () => {
        if (!invoiceRef.current || !selectedInvoiceWithItems) return;
        if (isDownloading) return;

        setIsDownloading(true);

        try {
            // ✅ Yahan background "white" fix hai taake dark mode mein bhi PDF white bane
            const canvas = await html2canvas(invoiceRef.current, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: "#ffffff",
                width: invoiceRef.current.scrollWidth,
                height: invoiceRef.current.scrollHeight,
            });

            const imgData = canvas.toDataURL("image/png");
            const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: paperSize });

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

            // ✅ Build file name: customerName-YYYY-MM-DD.pdf
            const defaultName = buildInvoiceFileName(selectedInvoiceWithItems);

            // ✅ Native "Save As" dialog
            const filePath = await save({
                defaultPath: defaultName,
                filters: [{ name: "PDF", extensions: ["pdf"] }],
            });

            if (filePath) {
                const bytes = new Uint8Array(pdf.output("arraybuffer"));
                await writeFile(filePath, bytes);
                dispatch(
                    showToast({
                        type: "success",
                        message: `✅ Saved ${defaultName}. This invoice needs ${paperSize.toUpperCase()} paper.`,
                    })
                );
            } else {
                // User cancelled the dialog
                dispatch(showToast({ type: "success", message: "Save cancelled." }));
            }
        } catch (err) {
            console.error("PDF generation failed:", err);
            dispatch(showToast({ type: "error", message: "PDF generation failed. Please try again." }));
        } finally {
            setIsDownloading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-main-bg flex items-center justify-center transition-colors duration-300">
                <div className="text-text-muted text-sm animate-pulse">Invoice load ho raha hai...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-main-bg flex items-center justify-center flex-col gap-4 transition-colors duration-300">
                <div className="text-red-500 text-sm font-medium">Error: {error}</div>
                <div className="text-xs text-text-muted">Invoice ID: {id}</div>
                <button
                    onClick={() => {
                        if (cameFromEdit && id) {
                            navigate(`/invoices/edit/${id}`);
                        } else {
                            navigate("/invoices");
                        }
                    }}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 transition"
                >
                    Back to {cameFromEdit ? "Edit" : "Invoices"}
                </button>
            </div>
        );
    }

    if (!selectedInvoiceWithItems) {
        return (
            <div className="min-h-screen bg-main-bg flex items-center justify-center flex-col gap-4 transition-colors duration-300">
                <div className="text-text-muted text-sm">Invoice #{id} not found.</div>
                <button
                    onClick={() => {
                        if (cameFromEdit && id) {
                            navigate(`/invoices/edit/${id}`);
                        } else {
                            navigate("/invoices");
                        }
                    }}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 transition"
                >
                    Back to {cameFromEdit ? "Edit" : "Invoices"}
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-main-bg p-4 print:p-0 print:bg-white transition-colors duration-300">
            {/* Toolbar - hidden in print */}
            <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between print:hidden">
                <button
                    type="button"
                    onClick={() => {
                        // ✅ Agar edit page se aaye hain, toh wapis edit page par jayenge
                        if (cameFromEdit && id) {
                            navigate(`/invoices/edit/${id}`);
                        } else {
                            // Warna list page par jayenge
                            navigate("/invoices");
                        }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold transition-all cursor-pointer"
                >
                    <FaArrowLeft className="text-[10px]" /> Back
                </button>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setPaperSize(paperSize === "a4" ? "a5" : "a4")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold transition-all cursor-pointer"
                    >
                        {paperSize === "a4" ? (
                            <FaCompress className="text-[10px]" />
                        ) : (
                            <FaExpand className="text-[10px]" />
                        )}
                        {paperSize.toUpperCase()}
                    </button>

                    <button
                        type="button"
                        onClick={handlePrint}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold transition-all cursor-pointer"
                    >
                        <FaPrint className="text-[10px]" /> Print
                    </button>

                    <button
                        type="button"
                        onClick={handleDownloadPDF}
                        disabled={isDownloading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isDownloading ? (
                            <FaSpinner className="text-[10px] animate-spin" />
                        ) : (
                            <FaFileDownload className="text-[10px]" />
                        )}
                        {isDownloading ? "Saving..." : "Download PDF"}
                    </button>
                </div>
            </div>

            {/* Invoice Paper (Hamesha White rahega) */}
            <div className="mx-auto print:mx-0 print:w-full">
                <div className="shadow-lg print:shadow-none transition-all duration-300 origin-top w-fit mx-auto bg-white">
                    <InvoicePrintable
                        ref={invoiceRef}
                        invoice={selectedInvoiceWithItems}
                        products={products}
                        paperSize={paperSize}
                    />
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
                }
            `}</style>
        </div>
    );
};

export default Invoice_View;