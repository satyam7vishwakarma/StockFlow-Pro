import { useRef, useState } from "react";

import type { FormEvent } from "react";

import {
  X,
  Wallet,
  IndianRupee,
  Loader2,
  AlertCircle,
} from "lucide-react";

import axios from "axios";
import toast from "react-hot-toast";

import { collectPayment } from "../services/invoiceService";

import type {
  Invoice,
  CollectionMethod,
  PaymentFormData,
} from "../types/invoice";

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

const inputStyle =
  "w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 disabled:bg-slate-100";

export default function PaymentForm({
  invoice,
  onClose,
  onSuccess,
}: Props) {
  const [amount, setAmount] = useState(
    String(invoice.dueAmount)
  );

  const [paymentMethod, setPaymentMethod] =
    useState<CollectionMethod>("CASH");

  const [paymentReference, setPaymentReference] =
    useState("");

  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);

  const [uncertain, setUncertain] =
    useState(false);

  const submitting = useRef(false);

  const pendingRequest =
    useRef<PaymentFormData | null>(null);

  const numericAmount = Number(amount);

  const validAmount =
    amount.trim() !== "" &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    numericAmount <= invoice.dueAmount &&
    /^\d+(\.\d{1,2})?$/.test(amount);

  const remainingDue = validAmount
    ? Math.round(
        (invoice.dueAmount - numericAmount) * 100
      ) / 100
    : invoice.dueAmount;

  const handleClose = () => {
    if (submitting.current) return;

    if (
      uncertain &&
      !window.confirm(
        "Payment result is uncertain. Check payment history before recording another payment. Close anyway?"
      )
    ) {
      return;
    }

    onClose();
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting.current) return;

    if (
      invoice.status !== "COMPLETED" ||
      invoice.dueAmount <= 0
    ) {
      toast.error(
        "This invoice cannot receive payments"
      );

      return;
    }

    if (!pendingRequest.current && !validAmount) {
      toast.error(
        "Enter a valid payment amount"
      );

      return;
    }

    submitting.current = true;
    setSaving(true);

    try {
      if (!pendingRequest.current) {
        pendingRequest.current = {
          amount: numericAmount,

          paymentMethod,

          paymentReference:
            paymentReference.trim(),

          notes: notes.trim(),

          requestId: crypto.randomUUID(),
        };
      }

      const result = await collectPayment(
        invoice._id,
        pendingRequest.current
      );

      pendingRequest.current = null;

      setUncertain(false);

      toast.success(result.message);

      onSuccess(result.invoice);

    } catch (error) {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;

      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      if (
        status === undefined ||
        status >= 500 ||
        status === 409
      ) {
        setUncertain(true);

        toast.error(
          "Check payment history or retry the same request"
        );
      } else {
        if (!uncertain) {
          pendingRequest.current = null;
        }

        toast.error(
          typeof message === "string"
            ? message
            : "Payment could not be recorded"
        );
      }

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
        aria-label="Collect payment"
        className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        <header className="flex items-center justify-between border-b p-5">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-green-100 p-3 text-green-700">
              <Wallet size={24} />
            </div>

            <div>
              <h2 className="text-xl font-bold">
                Collect Payment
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
            onClick={handleClose}
            className="rounded-lg p-2 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={24} />
          </button>

        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-5"
        >

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="font-semibold">
              {invoice.customerName}
            </p>

            <div className="mt-3 space-y-2 text-sm">

              <div className="flex justify-between">
                <span>Invoice Total</span>
                <strong>
                  {currency(invoice.grandTotal)}
                </strong>
              </div>

              <div className="flex justify-between">
                <span>Already Paid</span>
                <strong className="text-green-700">
                  {currency(invoice.paidAmount)}
                </strong>
              </div>

              <div className="flex justify-between border-t pt-3">
                <span>Outstanding</span>
                <strong className="text-red-600">
                  {currency(invoice.dueAmount)}
                </strong>
              </div>

            </div>

          </div>

          {uncertain && (
            <div className="flex gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">
              <AlertCircle size={20} className="shrink-0" />
              Payment result needs verification. Retry uses
              the same request ID. Do not record a separate
              payment until history is checked.
            </div>
          )}

          <div>

            <div className="mb-2 flex justify-between">

              <label
                htmlFor="collection-amount"
                className="text-sm font-semibold"
              >
                Payment Amount
              </label>

              <button
                type="button"
                disabled={saving || uncertain}
                onClick={() =>
                  setAmount(String(invoice.dueAmount))
                }
                className="text-sm font-semibold text-blue-600 disabled:opacity-50"
              >
                Pay Full Amount
              </button>

            </div>

            <div className="relative">

              <IndianRupee
                size={18}
                className="absolute left-3 top-3.5 text-slate-400"
              />

              <input
                id="collection-amount"
                type="number"
                min="0.01"
                max={invoice.dueAmount}
                step="0.01"
                required
                disabled={saving || uncertain}
                value={amount}
                onChange={(event) =>
                  setAmount(event.target.value)
                }
                className={`${inputStyle} pl-10`}
              />

            </div>

          </div>

          <div>

            <label
              htmlFor="collection-method"
              className="mb-2 block text-sm font-semibold"
            >
              Payment Method
            </label>

            <select
              id="collection-method"
              value={paymentMethod}
              disabled={saving || uncertain}
              onChange={(event) =>
                setPaymentMethod(
                  event.target.value as CollectionMethod
                )
              }
              className={inputStyle}
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">
                Bank Transfer
              </option>
            </select>

          </div>

          <div>

            <label
              htmlFor="collection-reference"
              className="mb-2 block text-sm font-semibold"
            >
              Payment Reference
            </label>

            <input
              id="collection-reference"
              type="text"
              maxLength={100}
              value={paymentReference}
              disabled={saving || uncertain}
              onChange={(event) =>
                setPaymentReference(event.target.value)
              }
              placeholder="Transaction ID or receipt number"
              className={inputStyle}
            />

          </div>

          <div>

            <label
              htmlFor="collection-notes"
              className="mb-2 block text-sm font-semibold"
            >
              Notes
            </label>

            <textarea
              id="collection-notes"
              rows={3}
              maxLength={1000}
              value={notes}
              disabled={saving || uncertain}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              placeholder="Optional payment notes"
              className={inputStyle}
            />

          </div>

          <div className="flex justify-between rounded-xl bg-blue-50 p-4 text-blue-800">

            <span className="font-medium">
              Remaining Due
            </span>

            <strong>
              {currency(remainingDue)}
            </strong>

          </div>

          <p className="text-xs text-slate-500">
            Record only payments already received.
            This does not initiate an online transaction.
          </p>

          <div className="flex justify-end gap-3 border-t pt-4">

            <button
              type="button"
              disabled={saving}
              onClick={handleClose}
              className="rounded-xl border px-5 py-3"
            >
              Close
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                (!validAmount && !uncertain)
              }
              className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >

              {saving ? (
                <Loader2
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Wallet size={18} />
              )}

              {saving
                ? "Saving..."
                : uncertain
                  ? "Retry Same Payment"
                  : "Record Payment"}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}