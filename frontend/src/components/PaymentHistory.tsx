import { useEffect, useState } from "react";

import {
  X,
  History,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Wallet,
} from "lucide-react";

import { getPaymentHistory } from "../services/invoiceService";

import type {
  Invoice,
  PaymentHistoryResponse,
} from "../types/invoice";

interface Props {
  invoice: Invoice;
  onClose: () => void;
}

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(value);

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
  });

export default function PaymentHistory({
  invoice,
  onClose,
}: Props) {
  const [data, setData] =
    useState<PaymentHistoryResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [page, setPage] = useState(1);

  const [refreshKey, setRefreshKey] =
    useState(0);

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const result = await getPaymentHistory(
          invoice._id,
          page,
          10
        );

        if (active) {
          setData(result);
        }

      } catch {
        if (active) {
          setError(
            "Unable to load payment history"
          );
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      active = false;
    };

  }, [invoice._id, page, refreshKey]);

  const summary = data?.invoice || invoice;

  const cancelled =
    summary.status === "CANCELLED";

  return (
    <div className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3">

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Payment history"
        className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >

        <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <History size={24} />
            </div>

            <div>

              <h2 className="text-xl font-bold">
                Payment History
              </h2>

              <p className="text-sm text-slate-500">
                {invoice.invoiceNumber}
              </p>

            </div>

          </div>

          <div className="flex gap-2">

            <button
              type="button"
              title="Refresh"
              disabled={loading}
              onClick={() =>
                setRefreshKey((previous) => previous + 1)
              }
              className="rounded-lg border p-2 disabled:opacity-50"
            >
              <RefreshCw
                size={20}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="rounded-lg p-2 hover:bg-slate-100"
            >
              <X size={24} />
            </button>

          </div>

        </header>

        <div className="space-y-5 p-5">

          <div className="grid gap-3 sm:grid-cols-3">

            {[
              {
                label: "Invoice Total",
                value: summary.grandTotal,
                color: "bg-blue-50 text-blue-700",
              },
              {
                label: "Paid Amount",
                value: summary.paidAmount,
                color: "bg-green-50 text-green-700",
              },
              {
                label: "Outstanding",
                value: cancelled ? 0 : summary.dueAmount,
                color: "bg-orange-50 text-orange-700",
              },
            ].map((item) => (

              <div
                key={item.label}
                className={`rounded-xl p-4 ${item.color}`}
              >

                <p className="text-sm">
                  {item.label}
                </p>

                <p className="mt-2 text-2xl font-bold">
                  {currency(item.value)}
                </p>

              </div>

            ))}

          </div>

          {cancelled && (
            <div className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
              Invoice cancelled. No payment is due.
            </div>
          )}

          {loading ? (

            <div className="flex justify-center py-16">
              <Loader2
                size={32}
                className="animate-spin text-blue-600"
              />
            </div>

          ) : error ? (

            <div className="rounded-xl bg-red-50 p-4 text-red-700">
              {error}. Please refresh and try again.
            </div>

          ) : data?.payments.length ? (

            <div className="overflow-x-auto rounded-xl border">

              <table className="w-full min-w-[850px] text-sm">

                <thead className="bg-slate-50 text-slate-600">

                  <tr>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left">Method</th>
                    <th className="p-3 text-left">Reference</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3 text-right">Remaining Due</th>
                    <th className="p-3 text-left">Received By</th>
                    <th className="p-3 text-left">Notes</th>
                  </tr>

                </thead>

                <tbody>

                  {data.payments.map((payment) => (

                    <tr
                      key={payment._id}
                      className="border-t"
                    >

                      <td className="p-3">
                        {formatDate(payment.createdAt)}
                      </td>

                      <td className="p-3">
                        <span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                          {payment.paymentMethod.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="p-3">
                        {payment.paymentReference || "-"}
                      </td>

                      <td className="p-3 text-right font-bold text-green-700">
                        {currency(payment.amount)}
                      </td>

                      <td className="p-3 text-right">
                        {currency(payment.remainingDue)}
                      </td>

                      <td className="p-3">
                        {payment.receivedBy &&
                        typeof payment.receivedBy === "object"
                          ? payment.receivedBy.name
                          : "Admin"}
                      </td>

                      <td className="p-3">
                        {payment.notes || "-"}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          ) : (

            <div className="flex flex-col items-center py-12">

              <Wallet
                size={40}
                className="text-slate-300"
              />

              <h3 className="mt-3 font-semibold">
                No additional payments recorded
              </h3>

            </div>

          )}

          {data && (

            <div className="flex flex-wrap items-center justify-between gap-3">

              <p className="text-sm text-slate-500">
                {data.pagination.total} payment records
              </p>

              <div className="flex items-center gap-3">

                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1 || loading}
                  onClick={() =>
                    setPage((previous) => previous - 1)
                  }
                  className="rounded-lg border p-2 disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="text-sm">
                  Page {page} of{" "}
                  {Math.max(data.pagination.totalPages, 1)}
                </span>

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={
                    page >= data.pagination.totalPages ||
                    loading
                  }
                  onClick={() =>
                    setPage((previous) => previous + 1)
                  }
                  className="rounded-lg border p-2 disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>

              </div>

            </div>

          )}

          <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            This history contains payments collected after
            invoice creation. Any original payment is
            included in the invoice's total paid amount.
          </p>

        </div>

      </div>

    </div>
  );
}