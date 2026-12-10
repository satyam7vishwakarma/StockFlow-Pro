const Invoice = require("../models/Invoice");

const roundMoney = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const getDateRange = (query) => {
  const today = new Date();

  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(today);

  const period = query.period || "monthly";

  let startDate;
  let endDate;

  if (period === "daily") {
    startDate = todayIST;
    endDate = todayIST;
  } else if (period === "monthly") {
    startDate = `${todayIST.slice(0, 7)}-01`;
    endDate = todayIST;
  } else if (period === "yearly") {
    startDate = `${todayIST.slice(0, 4)}-01-01`;
    endDate = todayIST;
  } else if (period === "custom") {
    startDate = query.startDate;
    endDate = query.endDate;
  } else {
    throw new Error("Invalid report period");
  }

  const validDate = (value) => {
    if (
      typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
      return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  };

  if (
    !validDate(startDate) ||
    !validDate(endDate) ||
    startDate > endDate
  ) {
    throw new Error("Invalid date range");
  }

  const start = new Date(
    `${startDate}T00:00:00+05:30`
  );

  const end = new Date(
    `${endDate}T00:00:00+05:30`
  );

  end.setUTCDate(end.getUTCDate() + 1);

  if (
    end.getTime() - start.getTime() >
    366 * 24 * 60 * 60 * 1000
  ) {
    throw new Error("Maximum report range is 366 days");
  }

  return {
    period,
    startDate,
    endDate,
    start,
    end,
  };
};

/* =========================================
   SALES REPORT
========================================= */

const getSalesReport = async (req, res) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  let range;

  try {
    range = getDateRange(req.query);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  try {
    const result = await Invoice.aggregate([
      {
        $match: {
          status: "COMPLETED",
          invoiceDate: {
            $gte: range.start,
            $lt: range.end,
          },
        },
      },

      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,

                totalInvoices: { $sum: 1 },

                totalSales: {
                  $sum: "$grandTotal",
                },

                netSales: {
                  $sum: "$taxableAmount",
                },

                totalCost: {
                  $sum: "$totalCost",
                },

                totalProfit: {
                  $sum: "$totalProfit",
                },

                totalDiscount: {
                  $sum: "$discountAmount",
                },

                totalGST: {
                  $sum: "$totalGST",
                },

                totalCGST: {
                  $sum: "$totalCGST",
                },

                totalSGST: {
                  $sum: "$totalSGST",
                },

                totalIGST: {
                  $sum: "$totalIGST",
                },

                totalPaid: {
                  $sum: "$paidAmount",
                },

                totalDue: {
                  $sum: "$dueAmount",
                },
              },
            },

            {
              $project: {
                _id: 0,
              },
            },
          ],

          /* DAILY OR MONTHLY SALES CHART */

          salesTrend: [
            {
              $group: {
                _id: {
                  $dateToString: {
                    format:
                      range.period === "yearly"
                        ? "%Y-%m"
                        : "%Y-%m-%d",

                    date: "$invoiceDate",
                    timezone: "Asia/Kolkata",
                  },
                },

                sales: {
                  $sum: "$grandTotal",
                },

                profit: {
                  $sum: "$totalProfit",
                },

                invoices: {
                  $sum: 1,
                },
              },
            },

            {
              $sort: {
                _id: 1,
              },
            },

            {
              $project: {
                _id: 0,
                date: "$_id",
                sales: 1,
                profit: 1,
                invoices: 1,
              },
            },
          ],

          /* TOP SELLING PRODUCTS */

          topProducts: [
            {
              $unwind: "$items",
            },

            {
              $group: {
                _id: "$items.product",

                productName: {
                  $first: "$items.productName",
                },

                sku: {
                  $first: "$items.sku",
                },

                unit: {
                  $first: "$items.unit",
                },

                quantity: {
                  $sum: "$items.quantity",
                },

                revenue: {
                  $sum: "$items.taxableAmount",
                },

                gst: {
                  $sum: "$items.gstAmount",
                },
              },
            },

            {
              $sort: {
                revenue: -1,
                _id: 1,
              },
            },

            {
              $limit: 10,
            },

            {
              $project: {
                _id: 0,
                productId: "$_id",
                productName: 1,
                sku: 1,
                unit: 1,
                quantity: 1,
                revenue: 1,
                gst: 1,
              },
            },
          ],

          /* PAYMENT METHOD REPORT */

          paymentBreakdown: [
            {
              $group: {
                _id: "$paymentMethod",

                invoices: {
                  $sum: 1,
                },

                amount: {
                  $sum: "$paidAmount",
                },

                dueAmount: {
                  $sum: "$dueAmount",
                },
              },
            },

            {
              $sort: {
                amount: -1,
              },
            },

            {
              $project: {
                _id: 0,
                method: "$_id",
                invoices: 1,
                amount: 1,
                dueAmount: 1,
              },
            },
          ],

          /* GST RATE REPORT */

          gstBreakdown: [
            {
              $unwind: "$items",
            },

            {
              $group: {
                _id: "$items.gstRate",

                taxableAmount: {
                  $sum: "$items.taxableAmount",
                },

                cgst: {
                  $sum: "$items.cgst",
                },

                sgst: {
                  $sum: "$items.sgst",
                },

                igst: {
                  $sum: "$items.igst",
                },

                totalGST: {
                  $sum: "$items.gstAmount",
                },
              },
            },

            {
              $sort: {
                _id: 1,
              },
            },

            {
              $project: {
                _id: 0,
                gstRate: "$_id",
                taxableAmount: 1,
                cgst: 1,
                sgst: 1,
                igst: 1,
                totalGST: 1,
              },
            },
          ],
        },
      },
    ]);

    const data = result[0] || {};

    const summary = data.summary?.[0] || {
      totalInvoices: 0,
      totalSales: 0,
      netSales: 0,
      totalCost: 0,
      totalProfit: 0,
      totalDiscount: 0,
      totalGST: 0,
      totalCGST: 0,
      totalSGST: 0,
      totalIGST: 0,
      totalPaid: 0,
      totalDue: 0,
    };

    for (const key of Object.keys(summary)) {
      summary[key] = roundMoney(summary[key]);
    }

    summary.averageInvoiceValue =
      summary.totalInvoices > 0
        ? roundMoney(
            summary.totalSales /
              summary.totalInvoices
          )
        : 0;

    summary.profitMargin =
      summary.netSales > 0
        ? roundMoney(
            (summary.totalProfit /
              summary.netSales) *
              100
          )
        : 0;

    return res.status(200).json({
      success: true,

      period: range.period,

      startDate: range.startDate,

      endDate: range.endDate,

      summary,

      salesTrend: data.salesTrend || [],

      topProducts: data.topProducts || [],

      paymentBreakdown:
        data.paymentBreakdown || [],

      gstBreakdown:
        data.gstBreakdown || [],
    });
  } catch (error) {
    console.error(
      "Sales Report Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to generate sales report",
    });
  }
};

module.exports = {
  getSalesReport,
};