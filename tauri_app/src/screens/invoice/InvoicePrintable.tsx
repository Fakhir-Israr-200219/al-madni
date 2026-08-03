// InvoicePrintable.tsx
// Shared invoice paper layout. Used by Invoice_View.tsx (on-screen) and
// Invoice_List.tsx (rendered off-screen to capture with html2canvas for PDF export).
import React, { forwardRef } from "react";
import { InvoiceWithItemsResponseDto } from "../../app/Slices/invoiceSlice";

const toNum = (val: unknown): number => {
  const n = typeof val === "string" ? parseFloat(val) : Number(val);
  return Number.isFinite(n) ? n : 0;
};

export type PaperSize = "a4" | "a5";

interface InvoicePrintableProps {
  invoice: InvoiceWithItemsResponseDto;
  products: any[];
  paperSize: PaperSize;
}

const paperClasses: Record<PaperSize, string> = {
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

const InvoicePrintable = forwardRef<HTMLDivElement, InvoicePrintableProps>(
  ({ invoice: inv, products, paperSize }, ref) => {
    const grandTotal = toNum(inv.grand_total);
    const paidAmount = toNum(inv.paid_amount);
    const dueAmount = toNum(inv.due_amount);
    const totalAmount = toNum(inv.total_amount);
    const discountAmount = toNum(inv.discount_amount);
    const taxAmount = toNum(inv.tax_amount);

    return (
      <div
        ref={ref}
        className={`bg-white mx-auto p-8 ${paperClasses[paperSize]}`}
      >
        {/* ===== HEADER ===== */}
        <div className="flex items-start justify-between border-b-2 border-orange-500 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">INVOICE</h1>
            <p className="text-sm text-gray-500 mt-1 font-mono">#{inv.invoice_number}</p>
          </div>
          <div className="text-right space-y-1">
            <span
              className={`inline-block px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wide border ${
                statusColors[inv.status] || "bg-gray-100 text-gray-600 border-gray-200"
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
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Billed To</p>
            <p className="font-bold text-gray-900 text-sm">{inv.customer_name || "Walk-in Customer"}</p>
            <p className="text-gray-500">Customer ID: {inv.customer_id ?? "N/A"}</p>
          </div>

          <div className="text-right space-y-1">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Invoice Details</p>
            <p className="text-gray-700">
              <span className="font-semibold text-gray-900">Employee:</span> {inv.employee_name || "—"}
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
              {!inv.items || inv.items.length === 0 ? (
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
                      <td className="py-2 px-2 font-medium">{prod?.name || `Product #${item.product_id}`}</td>
                      <td className="py-2 px-2 text-right">{item.quantity}</td>
                      <td className="py-2 px-2 text-right">Rs. {unitPrice.toLocaleString()}</td>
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

            <div className={`flex justify-between font-bold ${dueAmount > 0 ? "text-red-500" : "text-gray-700"}`}>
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
    );
  }
);

InvoicePrintable.displayName = "InvoicePrintable";
export default InvoicePrintable;