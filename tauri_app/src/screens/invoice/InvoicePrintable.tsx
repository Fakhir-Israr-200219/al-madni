
import { forwardRef, useMemo } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../app/store";
import { InvoiceWithItemsResponseDto } from "../../app/Slices/invoiceSlice";

const toNum = (val: unknown): number => {
  const n = typeof val === "string" ? parseFloat(val) : Number(val);
  return Number.isFinite(n) ? n : 0;
};

export type PaperSize = "a4" | "a5";

interface InvoicePrintableProps {
  invoices: InvoiceWithItemsResponseDto[];
  products: any[];
  paperSize?: PaperSize;
}

const statusColors: Record<string, string> = {
  paid: "bg-emerald-100 text-emerald-800 border-emerald-300",
  pending: "bg-amber-100 text-amber-800 border-amber-300",
  partial: "bg-blue-100 text-blue-800 border-blue-300",
  cancelled: "bg-red-100 text-red-800 border-red-300",
  refunded: "bg-purple-100 text-purple-800 border-purple-300",
};

interface InvoiceChunk {
  invoice: InvoiceWithItemsResponseDto;
  items: NonNullable<InvoiceWithItemsResponseDto["items"]>;
  startIndex: number;
  isFirst: boolean;
  isLast: boolean;
}

interface PrintPage {
  chunks: InvoiceChunk[];
}

const A4_ITEM_LIMIT = 8;
const A5_ITEM_LIMIT = 5;
const MAX_INVOICE_SECTIONS_PER_PAGE = 2;

const InvoicePrintable = forwardRef<HTMLDivElement, InvoicePrintableProps>(
  ({ invoices, products, paperSize }, ref) => {

    const { settings } = useSelector(
      (state: RootState) => state.setting
    );

    const footerNote =
      settings["invoice_note"] || "Thank you for your business!";

    // Automatically determine paper size
    const totalItems = invoices.reduce(
      (sum, inv) => sum + (inv.items?.length || 0),
      0
    );
    const resolvedPaperSize: PaperSize =
      invoices.length > 1
        ? "a4"
        : totalItems > A5_ITEM_LIMIT
          ? "a4"
          : "a5";

    const activePaperSize: PaperSize = resolvedPaperSize;

    // Generate invoice chunks and distribute them across pages

    const pages = useMemo(() => {
      const itemLimit =
        activePaperSize === "a4"
          ? A4_ITEM_LIMIT
          : A5_ITEM_LIMIT;

      const result: PrintPage[] = [];

      let currentPage: PrintPage = { chunks: [] };
      let currentItems = 0;

      const pushPage = () => {
        if (currentPage.chunks.length > 0) {
          result.push(currentPage);
        }

        currentPage = { chunks: [] };
        currentItems = 0;
      };

      invoices.forEach((invoice) => {
        const items = invoice.items || [];
        const total = items.length;

        // Empty invoice
        if (total === 0) {
          if (
            currentPage.chunks.length >=
            MAX_INVOICE_SECTIONS_PER_PAGE
          ) {
            pushPage();
          }

          currentPage.chunks.push({
            invoice,
            items: [],
            startIndex: 0,
            isFirst: true,
            isLast: true,
          });

          return;
        }

        let offset = 0;

        while (offset < total) {
          // Start a new page only when necessary
          if (
            currentItems >= itemLimit ||
            currentPage.chunks.length >=
            MAX_INVOICE_SECTIONS_PER_PAGE
          ) {
            pushPage();
          }

          // Fill the remaining space on the current page
          const availableSlots = itemLimit - currentItems;
          const takeCount = Math.min(
            availableSlots,
            total - offset
          );

          const chunkItems = items.slice(
            offset,
            offset + takeCount
          );

          currentPage.chunks.push({
            invoice,
            items: chunkItems,
            startIndex: offset,
            isFirst: offset === 0,
            isLast: offset + takeCount >= total,
          });

          currentItems += takeCount;
          offset += takeCount;

          if (currentItems >= itemLimit) {
            pushPage();
          }
        }
      });

      pushPage();

      return result;
    }, [invoices, activePaperSize]);

    const paperClasses =
      activePaperSize === "a4"
        ? "w-[210mm] h-[297mm]"
        : "w-[148mm] h-[210mm]";

    const pagePadding =
      activePaperSize === "a4" ? "p-8" : "p-5";

    const formatDate = (date: string) =>
      new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

    const renderInvoice = (chunk: InvoiceChunk) => {

      const { invoice: inv } = chunk;

      return (
        <section
          key={`${inv.id}-${chunk.startIndex}`}
          className="border border-gray-200 rounded-lg overflow-hidden mb-4 bg-white"
        >

          {/* Invoice Header */}
          <div className="flex justify-between items-center bg-slate-50 border-b border-gray-200 px-4 py-3">

            <div>
              <h2 className="text-lg font-black text-gray-900">
                INVOICE
              </h2>

              <p className="text-xs font-mono text-gray-500">
                #{inv.invoice_number}
              </p>
            </div>

            <div className="text-right">
              <span className={`inline-block px-2 py-1 rounded border text-[10px] font-bold uppercase ${statusColors[inv.status] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
                {inv.status}
              </span>

              <p className="text-[10px] text-gray-500 mt-1">
                {formatDate(inv.created_at)}
              </p>
            </div>
          </div>

          {/* Customer and Invoice Details */}

          <div className="grid grid-cols-2 gap-4 px-4 py-3 border-b border-gray-100">

            <div>
              <p className="text-[9px] uppercase font-bold tracking-wider text-gray-400">
                Billed To
              </p>

              <p className="text-sm font-bold text-gray-900">
                {inv.customer_name || "Walk-in Customer"}
              </p>

              <p className="text-[10px] text-gray-500">
                Customer ID: {inv.customer_id ?? "N/A"}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[9px] uppercase font-bold tracking-wider text-gray-400">
                Invoice Details
              </p>

              <p className="text-xs text-gray-700">
                Employee: {inv.employee_name || "—"}
              </p>

              <p className="text-xs text-gray-700">
                Invoice ID: #{inv.id}
              </p>
            </div>
          </div>


          {!chunk.isFirst && (
            <div className="px-4 py-2 bg-orange-50 border-b border-orange-100">
              <p className="text-[10px] font-semibold text-orange-700">
                Invoice #{inv.invoice_number} — Continued
              </p>
            </div>
          )}

          {/* Items */}
          <div className="px-3 py-2">

            <table className="w-full text-[10px] border-collapse">

              <thead>
                <tr className="bg-gray-50 border-y border-gray-200">

                  <th className="text-left py-2 px-2 w-8">
                    #
                  </th>

                  <th className="text-left py-2 px-2">
                    Product
                  </th>

                  <th className="text-right py-2 px-2">
                    Qty
                  </th>

                  <th className="text-right py-2 px-2">
                    Unit Price
                  </th>

                  <th className="text-right py-2 px-2">
                    Discount
                  </th>

                  <th className="text-right py-2 px-2">
                    Line Total
                  </th>

                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">

                {chunk.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-3 text-center text-gray-400">
                      No items found.
                    </td>
                  </tr>
                ) : (
                  chunk.items.map((item, idx) => {

                    const prod = products.find(
                      (p) => p.id === item.product_id
                    );

                    const unitPrice = toNum(item.unit_price);
                    const subtotal = toNum(item.subtotal);

                    const discText = item.discount_percentage
                      ? `${toNum(item.discount_percentage)}%`
                      : item.manual_discount
                        ? `Rs. ${toNum(item.manual_discount).toLocaleString()}`
                        : "—";

                    return (
                      <tr
                        key={item.id}
                        className="text-gray-800"
                      >
                        <td className="py-2 px-2 text-gray-400">
                          {chunk.startIndex + idx + 1}
                        </td>

                        <td className="py-2 px-2 font-medium">
                          {prod?.name || `Product #${item.product_id}`}
                        </td>

                        <td className="py-2 px-2 text-right">
                          {item.quantity}
                        </td>

                        <td className="py-2 px-2 text-right whitespace-nowrap">
                          Rs. {unitPrice.toLocaleString()}
                        </td>

                        <td className="py-2 px-2 text-right text-gray-500">
                          {discText}
                        </td>

                        <td className="py-2 px-2 text-right font-bold whitespace-nowrap">
                          Rs. {subtotal.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })
                )}

              </tbody>
            </table>
          </div>
        </section>
      );
    };

    return (
      <div
        ref={ref}
        className="bg-white mx-auto"
        data-invoice-print-root
        data-paper-size={activePaperSize}
      >

        {pages.map((page, pageIndex) => (

          <div
            key={pageIndex}
            className={`invoice-print-page ${paperClasses} ${pagePadding} bg-white mx-auto relative flex flex-col`}
            style={{
              pageBreakAfter:
                pageIndex !== pages.length - 1
                  ? "always"
                  : "auto",
              breakAfter:
                pageIndex !== pages.length - 1
                  ? "page"
                  : "auto",
              boxSizing: "border-box",
            }}
          >

            {/* Page Header */}
            <div className="flex justify-between items-center border-b-2 border-orange-500 pb-2 mb-4">

              <div>
                <p className="text-xs font-black tracking-widest text-gray-900">
                  INVOICE COLLECTION
                </p>

                <p className="text-[9px] text-gray-400">
                  {invoices[0]?.customer_name || "Walk-in Customer"}
                </p>
              </div>

              <div className="text-right">
                <p className="text-[10px] font-bold text-gray-700">
                  {activePaperSize.toUpperCase()}
                </p>

                <p className="text-[9px] text-gray-400">
                  Page {pageIndex + 1} of {pages.length}
                </p>
              </div>

            </div>

            {/* Invoice Sections */}
            {/* Invoice Sections */}
            <div className="flex-1">
              {page.chunks.map(renderInvoice)}
            </div>


            {/* Page Total */}
            {(() => {
              const pageTotal = page.chunks.reduce(
                (pageSum, chunk) => {
                  const invoiceItemsTotal = chunk.items.reduce(
                    (itemSum, item) =>
                      itemSum + toNum(item.subtotal),
                    0
                  );

                  return pageSum + invoiceItemsTotal;
                },
                0
              );

              const itemCount = page.chunks.reduce(
                (sum, chunk) => sum + chunk.items.length,
                0
              );

              return (
                <div className="mt-3 mb-3 rounded-lg border-2 border-orange-500 bg-orange-50 p-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs font-black uppercase text-gray-900">
                        Page Total
                      </p>

                      <p className="text-[10px] text-gray-500">
                        {itemCount} items
                      </p>
                    </div>

                    <p className="text-lg font-black text-orange-700">
                      Rs. {pageTotal.toLocaleString("en-PK", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                </div>
              );
            })()}


            {/* Footer */}
            <div className="border-t border-gray-200 pt-2 mt-auto text-center">

              <p className="text-[9px] text-gray-500 whitespace-pre-wrap">
                {footerNote}
              </p>

              <p className="text-[8px] text-gray-300 mt-1">
                Computer-generated invoice. No signature required.
              </p>

            </div>

          </div>

        ))}

      </div>
    );
  }
);

InvoicePrintable.displayName = "InvoicePrintable";

export default InvoicePrintable;
