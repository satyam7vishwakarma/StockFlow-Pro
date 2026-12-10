import { useState } from "react";
import { createPortal } from "react-dom";

import {
  X,
  Printer,
  Receipt,
  Wallet,
  History,
  Ban,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import PaymentForm from "./PaymentForm";
import PaymentHistory from "./PaymentHistory";
import CancelInvoiceForm from "./CancelInvoiceForm";

import type { Invoice } from "../types/invoice";

export type InvoiceAction =
  | "view"
  | "payment"
  | "history"
  | "cancel";

interface Props {
  invoice: Invoice;
  onClose: () => void;
  onUpdated?: (invoice: Invoice) => void;
  initialAction?: InvoiceAction;
}

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(value);

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
  });

export default function InvoiceView({
  invoice,
  onClose,
  onUpdated,
  initialAction = "view",
}: Props) {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [action, setAction] =
    useState<InvoiceAction>(initialAction);

  const [currentInvoice, setCurrentInvoice] =
    useState(invoice);

  const cancelled =
    currentInvoice.status === "CANCELLED";

  const canCollect =
    isAdmin &&
    !cancelled &&
    currentInvoice.dueAmount > 0;

  const canCancel =
    isAdmin &&
    !cancelled &&
    currentInvoice.paidAmount === 0;

  const handleUpdated = (
    updatedInvoice: Invoice
  ) => {
    setCurrentInvoice(updatedInvoice);

    setAction("view");

    onUpdated?.(updatedInvoice);
  };

  const totals: [string, number][] = [
    ["Subtotal", currentInvoice.subtotal],
    ["Discount", currentInvoice.discountAmount],
    ["Taxable Amount", currentInvoice.taxableAmount],
    ["CGST", currentInvoice.totalCGST],
    ["SGST", currentInvoice.totalSGST],
    ["IGST", currentInvoice.totalIGST],
    ["Total GST", currentInvoice.totalGST],
  ];

  return createPortal(
    <div
      id="invoice-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"
    >

      <style>{`
        @media print {
          body, html {
            height: auto !important;
            overflow: visible !important;
            background: white !important;
          }

          body > :not(#invoice-overlay) {
            display: none !important;
          }

          #invoice-overlay,
          #invoice-modal {
            position: static !important;
            display: block !important;
            width: 100% !important;
            max-width: none !important;
            max-height: none !important;
            overflow: visible !important;
            padding: 0 !important;
            margin: 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            background: white !important;
            box-shadow: none !important;
          }

          #print-invoice {
            position: static !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            font-size: 11px !important;
            background: white !important;
          }

          #print-invoice .overflow-x-auto {
            overflow: visible !important;
          }

          #print-invoice table {
            width: 100% !important;
            min-width: 0 !important;
            border-collapse: collapse !important;
            font-size: 10px !important;
          }

          #print-invoice th,
          #print-invoice td {
            padding: 4px !important;
            overflow-wrap: anywhere;
          }

          #print-invoice tr {
            break-inside: avoid;
          }

          #print-invoice thead {
            display: table-header-group;
          }

          .no-print {
            display: none !important;
          }

          @page {
            size: A4;
            margin: 10mm;
          }
        }
      `}</style>

      <div
        id="invoice-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Invoice details"
        className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        {/* MODAL HEADER */}

        <header className="no-print sticky top-0 z-10 border-b bg-white p-4">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-3">

              <Receipt
                size={28}
                className="text-blue-600"
              />

              <div>

                <h2 className="text-xl font-bold">
                  Invoice Details
                </h2>

                <p className="text-sm text-slate-500">
                  {currentInvoice.invoiceNumber}
                </p>

              </div>

            </div>

            <div className="flex items-center gap-2">

              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-white hover:bg-blue-700"
              >
                <Printer size={18} />
                Print / PDF
              </button>

              <button
                type="button"
                aria-label="Close invoice"
                onClick={onClose}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={24} />
              </button>

            </div>

          </div>

          {/* ADMIN ACTIONS */}

          {isAdmin && (

            <div className="mt-4 flex flex-wrap gap-2">

              {canCollect && (

                <button
                  type="button"
                  onClick={() => setAction("payment")}
                  className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                >
                  <Wallet size={18} />
                  Collect Payment
                </button>

              )}

              <button
                type="button"
                onClick={() => setAction("history")}
                className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700"
              >
                <History size={18} />
                Payment History
              </button>

              {canCancel && (

                <button
                  type="button"
                  onClick={() => setAction("cancel")}
                  className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700"
                >
                  <Ban size={18} />
                  Cancel Invoice
                </button>

              )}

            </div>

          )}

          {isAdmin &&
            !cancelled &&
            currentInvoice.paidAmount > 0 && (

              <p className="mt-3 text-xs text-slate-500">
                Paid and partially paid invoices require
                a refund workflow before cancellation.
              </p>

            )}

        </header>

        {/* PRINTABLE INVOICE */}

        <div
          id="print-invoice"
          className="bg-white p-5 text-slate-900 md:p-8"
        >

          <div className="flex flex-wrap justify-between gap-5 border-b-2 border-slate-900 pb-6">

            <div>

              <h1 className="text-3xl font-bold">
                {currentInvoice.sellerName}
              </h1>

              <p className="mt-2 text-sm">
                {currentInvoice.sellerAddress}
              </p>

              <p className="text-sm">
                State: {currentInvoice.sellerState}
              </p>

              {currentInvoice.sellerGSTIN && (

                <p className="mt-1 text-sm font-semibold">
                  GSTIN: {currentInvoice.sellerGSTIN}
                </p>

              )}

            </div>

            <div className="text-right">

              <h2 className="text-2xl font-bold text-blue-700">

                {currentInvoice.sellerGSTIN
                  ? "TAX INVOICE"
                  : "DEMO INVOICE"}

              </h2>

              <p className="mt-2 font-semibold">
                {currentInvoice.invoiceNumber}
              </p>

              <p className="text-sm">
                Date: {formatDate(currentInvoice.invoiceDate)}
              </p>

              <p className="text-sm">
                Place of Supply:{" "}
                {currentInvoice.placeOfSupply}
              </p>

            </div>

          </div>

          {!currentInvoice.sellerGSTIN && (

            <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">
              Demonstration invoice only.
              Not a valid GST tax invoice.
            </div>

          )}

          {/* CANCELLATION DETAILS */}

          {cancelled && (

            <div className="mt-4 space-y-2 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-800">

              <h2 className="text-center text-xl font-bold">
                CANCELLED INVOICE
              </h2>

              <p className="text-sm">
                <strong>Reason:</strong>{" "}
                {currentInvoice.cancellationReason || "-"}
              </p>

              {currentInvoice.cancelledAt && (

                <p className="text-sm">
                  <strong>Cancelled On:</strong>{" "}
                  {formatDate(currentInvoice.cancelledAt)}
                </p>

              )}

              <p className="text-sm font-semibold">
                No payment is due. Original invoice amounts
                are retained for audit purposes.
              </p>

            </div>

          )}

          {/* CUSTOMER INFORMATION */}

          <div className="my-6 grid gap-4 sm:grid-cols-2">

            <div className="rounded-xl border p-4">

              <h3 className="mb-2 font-bold">
                Bill To
              </h3>

              <p className="font-semibold">
                {currentInvoice.customerName}
              </p>

              {currentInvoice.customerPhone && (

                <p className="text-sm">
                  Phone: {currentInvoice.customerPhone}
                </p>

              )}

              {currentInvoice.customerEmail && (

                <p className="text-sm">
                  Email: {currentInvoice.customerEmail}
                </p>

              )}

              {currentInvoice.customerGSTIN && (

                <p className="text-sm">
                  GSTIN: {currentInvoice.customerGSTIN}
                </p>

              )}

              <p className="mt-2 text-sm">
                {currentInvoice.billingAddress}
              </p>

            </div>

            <div className="rounded-xl border p-4">

              <h3 className="mb-2 font-bold">
                Ship To
              </h3>

              <p className="font-semibold">
                {currentInvoice.customerName}
              </p>

              <p className="mt-2 text-sm">

                {currentInvoice.shippingAddress ||
                  currentInvoice.billingAddress ||
                  "Not specified"}

              </p>

            </div>

          </div>

          {/* INVOICE ITEMS */}

          <div className="overflow-x-auto">

            <table className="w-full min-w-[720px] text-sm">

              <thead className="bg-slate-100">

                <tr className="border-y">

                  <th className="p-2 text-left">#</th>
                  <th className="p-2 text-left">Product</th>
                  <th className="p-2 text-left">HSN</th>
                  <th className="p-2 text-right">Qty</th>
                  <th className="p-2 text-right">Rate</th>
                  <th className="p-2 text-right">Discount</th>
                  <th className="p-2 text-right">Taxable</th>
                  <th className="p-2 text-right">GST</th>
                  <th className="p-2 text-right">Total</th>

                </tr>

              </thead>

              <tbody>

                {currentInvoice.items.map((item, index) => (

                  <tr
                    key={`${item.product}-${index}`}
                    className="border-b"
                  >

                    <td className="p-2">
                      {index + 1}
                    </td>

                    <td className="p-2">

                      <p className="font-medium">
                        {item.productName}
                      </p>

                      <p className="text-xs text-slate-500">
                        {item.sku}
                      </p>

                    </td>

                    <td className="p-2">
                      {item.hsnCode || "-"}
                    </td>

                    <td className="p-2 text-right">
                      {item.quantity} {item.unit}
                    </td>

                    <td className="p-2 text-right">
                      {currency(item.sellingPrice)}
                    </td>

                    <td className="p-2 text-right">
                      {currency(item.discount)}
                    </td>

                    <td className="p-2 text-right">
                      {currency(item.taxableAmount)}
                    </td>

                    <td className="p-2 text-right">

                      <p>{item.gstRate}%</p>

                      <p className="text-xs">
                        {currency(item.gstAmount)}
                      </p>

                    </td>

                    <td className="p-2 text-right font-semibold">
                      {currency(item.total)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          {/* PAYMENT DETAILS AND TOTALS */}

          <div className="mt-6 grid gap-6 md:grid-cols-2">

            <div>

              <h3 className="mb-3 font-bold">
                Payment Details
              </h3>

              <div className="space-y-2 text-sm">

                <p>
                  Original Method:{" "}
                  <strong>
                    {currentInvoice.paymentMethod.replaceAll("_", " ")}
                  </strong>
                </p>

                <p>
                  Status:{" "}
                  <strong>
                    {cancelled
                      ? "CANCELLED"
                      : currentInvoice.paymentStatus}
                  </strong>
                </p>

                {currentInvoice.paymentReference && (

                  <p>
                    Original Reference:{" "}
                    {currentInvoice.paymentReference}
                  </p>

                )}

                <p>
                  Paid Amount:{" "}
                  <strong className="text-green-700">
                    {currency(currentInvoice.paidAmount)}
                  </strong>
                </p>

                <p>
                  Amount Payable:{" "}
                  <strong className="text-red-700">

                    {currency(
                      cancelled
                        ? 0
                        : currentInvoice.dueAmount
                    )}

                  </strong>
                </p>

              </div>

              {currentInvoice.notes && (

                <div className="mt-5">

                  <h3 className="font-bold">
                    Notes
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {currentInvoice.notes}
                  </p>

                </div>

              )}

            </div>

            <div className="space-y-3 rounded-xl border p-4">

              {totals.map(([label, value]) => (

                <div
                  key={label}
                  className="flex justify-between gap-3 text-sm"
                >

                  <span>{label}</span>

                  <span>{currency(value)}</span>

                </div>

              ))}

              <div className="flex justify-between gap-3 border-t-2 pt-3 text-xl font-bold">

                <span>
                  {cancelled
                    ? "Original Total"
                    : "Grand Total"}
                </span>

                <span>
                  {currency(currentInvoice.grandTotal)}
                </span>

              </div>

            </div>

          </div>

          {/* FOOTER */}

          <div className="mt-10 flex justify-between gap-5 border-t pt-5">

            <div>

              <p className="font-semibold">
                {cancelled
                  ? "Invoice cancelled"
                  : "Thank you for your business!"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Generated using StockFlow Pro
              </p>

            </div>

            <div className="text-right">

              <p className="font-semibold">
                {currentInvoice.sellerName}
              </p>

              <p className="mt-8 text-sm">
                Authorized Signatory
              </p>

            </div>

          </div>

        </div>

      </div>

      {/* PAYMENT COLLECTION MODAL */}

      {canCollect && action === "payment" && (

        <PaymentForm
          invoice={currentInvoice}
          onClose={() => setAction("view")}
          onSuccess={handleUpdated}
        />

      )}

      {/* PAYMENT HISTORY MODAL */}

      {isAdmin && action === "history" && (

        <PaymentHistory
          invoice={currentInvoice}
          onClose={() => setAction("view")}
        />

      )}

      {/* CANCELLATION MODAL */}

      {canCancel && action === "cancel" && (

        <CancelInvoiceForm
          invoice={currentInvoice}
          onClose={() => setAction("view")}
          onSuccess={handleUpdated}
        />

      )}

    </div>,

    document.body
  );
}