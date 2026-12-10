import { useRef, useState } from "react";

import type { FormEvent } from "react";

import {
  X,
  AlertTriangle,
  Ban,
  Loader2,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { cancelInvoice } from "../services/invoiceService";

import type { Invoice } from "../types/invoice";

interface Props {
  invoice: Invoice;
  onClose: () => void;
  onSuccess: (invoice: Invoice) => void;
}

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(value);

export default function CancelInvoiceForm({
  invoice,
  onClose,
  onSuccess,
}: Props) {
  const [reason, setReason] = useState("");

  const [confirmed, setConfirmed] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const submitting = useRef(false);

  const canCancel =
    invoice.status === "COMPLETED" &&
    invoice.paidAmount === 0;

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting.current) return;

    if (!canCancel) {
      toast.error(
        "Only unpaid invoices can be cancelled"
      );

      return;
    }

    if (reason.trim().length < 5) {
      toast.error(
        "Enter at least 5 characters for the reason"
      );

      return;
    }

    if (!confirmed) {
      toast.error(
        "Please confirm cancellation"
      );

      return;
    }

    submitting.current = true;
    setSaving(true);

    try {
      const result = await cancelInvoice(
        invoice._id,
        {
          reason: reason.trim(),
        }
      );

      toast.success(
        result.message ||
        "Invoice cancelled successfully"
      );

      onSuccess(result.invoice);

    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(
        typeof message === "string"
          ? message
          : "Cancellation result is uncertain. Refresh invoice status."
      );

    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3">

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cancel invoice"
        className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        <header className="flex items-center justify-between border-b p-5">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-red-100 p-3 text-red-700">
              <Ban size={24} />
            </div>

            <div>

              <h2 className="text-xl font-bold">
                Cancel Invoice
              </h2>

              <p className="text-sm text-slate-500">
                {invoice.invoiceNumber}
              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Close"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={24} />
          </button>

        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-5"
        >

          <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">

            <AlertTriangle
              size={24}
              className="shrink-0"
            />

            <div>

              <p className="font-bold">
                This action cannot be undone.
              </p>

              <p className="mt-2 text-sm">
                Product stock will be restored, customer
                outstanding balance will be reversed,
                and the invoice will be excluded from
                completed sales reports.
              </p>

            </div>

          </div>

          <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">

            <div className="flex justify-between gap-3">
              <span>Customer</span>
              <strong>{invoice.customerName}</strong>
            </div>

            <div className="flex justify-between">
              <span>Invoice Total</span>
              <strong>
                {currency(invoice.grandTotal)}
              </strong>
            </div>

            <div className="flex justify-between">
              <span>Paid Amount</span>
              <strong>
                {currency(invoice.paidAmount)}
              </strong>
            </div>

            <div className="flex justify-between">
              <span>Outstanding</span>
              <strong className="text-red-700">
                {currency(invoice.dueAmount)}
              </strong>
            </div>

          </div>

          {!canCancel && (

            <p className="rounded-xl bg-orange-50 p-3 text-sm text-orange-800">
              This invoice is not eligible for cancellation.
              Paid invoices require a refund workflow.
            </p>

          )}

          <div>

            <label
              htmlFor="cancellation-reason"
              className="mb-2 block text-sm font-semibold"
            >
              Cancellation Reason *
            </label>

            <textarea
              id="cancellation-reason"
              rows={4}
              required
              minLength={5}
              maxLength={500}
              disabled={saving || !canCancel}
              value={reason}
              onChange={(event) =>
                setReason(event.target.value)
              }
              placeholder="Enter cancellation reason..."
              className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-red-500"
            />

            <p className="mt-1 text-right text-xs text-slate-500">
              {reason.length}/500
            </p>

          </div>

          <label className="flex items-start gap-3 rounded-xl border p-3 text-sm">

            <input
              type="checkbox"
              checked={confirmed}
              disabled={saving || !canCancel}
              onChange={(event) =>
                setConfirmed(event.target.checked)
              }
              className="mt-1 h-4 w-4 accent-red-600"
            />

            I confirm that the sale has been reversed
            and all invoiced items are available to
            return to stock.

          </label>

          <div className="flex justify-end gap-3 border-t pt-4">

            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border px-4 py-3"
            >
              Go Back
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                !canCancel ||
                !confirmed ||
                reason.trim().length < 5
              }
              className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >

              {saving ? (
                <Loader2
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Ban size={18} />
              )}

              {saving
                ? "Cancelling..."
                : "Confirm Cancellation"}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}