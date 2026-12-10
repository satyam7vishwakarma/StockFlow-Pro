const Counter = require("../models/Counter");

/* =========================================
   INDIAN FINANCIAL YEAR
========================================= */

const getFinancialYear = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);

  const year = Number(
    parts.find((part) => part.type === "year").value
  );

  const month = Number(
    parts.find((part) => part.type === "month").value
  );

  const startYear =
    month >= 4 ? year : year - 1;

  const endYear = String(
    startYear + 1
  ).slice(-2);

  return `${startYear}-${endYear}`;
};

/* =========================================
   GENERATE UNIQUE INVOICE NUMBER
========================================= */

const generateInvoiceNumber = async (
  session,
  invoiceDate = new Date()
) => {
  if (!session || !session.inTransaction()) {
    throw new Error(
      "Invoice numbering requires an active transaction"
    );
  }

  const financialYear =
    getFinancialYear(invoiceDate);

  const counter = await Counter.findOneAndUpdate(
    {
      _id: `invoice-${financialYear}`,
    },

    {
      $inc: {
        sequence: 1,
      },
    },

    {
      new: true,
      upsert: true,
      session,
    }
  );

  if (counter.sequence > 999999) {
    throw new Error(
      "Invoice sequence limit exceeded"
    );
  }

  const sequence = String(
    counter.sequence
  ).padStart(6, "0");

  return `INV-${financialYear}-${sequence}`;
};

module.exports = {
  getFinancialYear,
  generateInvoiceNumber,
};