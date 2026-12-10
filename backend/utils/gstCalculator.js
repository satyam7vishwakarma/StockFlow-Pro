const roundMoney = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const normalizeState = (state) =>
  String(state || "").trim().toLowerCase();

const getTaxType = (sellerState, placeOfSupply) => {
  if (
    !normalizeState(sellerState) ||
    !normalizeState(placeOfSupply)
  ) {
    throw new Error("State information is required");
  }

  return normalizeState(sellerState) ===
    normalizeState(placeOfSupply)
    ? "INTRA_STATE"
    : "INTER_STATE";
};

const calculateItem = ({
  quantity,
  purchasePrice,
  sellingPrice,
  gstRate,
  discount = 0,
  taxType,
}) => {
  const values = [
    quantity,
    purchasePrice,
    sellingPrice,
    gstRate,
    discount,
  ];

  if (
    values.some(
      (value) =>
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0
    )
  ) {
    throw new Error("Invalid billing values");
  }

  if (quantity <= 0 || gstRate > 100) {
    throw new Error("Invalid quantity or GST rate");
  }

  if (
    !["INTRA_STATE", "INTER_STATE"].includes(taxType)
  ) {
    throw new Error("Invalid tax type");
  }

  const subtotal = roundMoney(
    quantity * sellingPrice
  );

  discount = roundMoney(discount);

  if (discount > subtotal) {
    throw new Error(
      "Discount cannot exceed item subtotal"
    );
  }

  const taxableAmount = roundMoney(
    subtotal - discount
  );

  const gstAmount = roundMoney(
    taxableAmount * gstRate / 100
  );

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (taxType === "INTRA_STATE") {
    cgst = roundMoney(gstAmount / 2);
    sgst = roundMoney(gstAmount - cgst);
  } else {
    igst = gstAmount;
  }

  const total = roundMoney(
    taxableAmount + gstAmount
  );

  const cost = roundMoney(
    quantity * purchasePrice
  );

  const profit = roundMoney(
    taxableAmount - cost
  );

  return {
    subtotal,
    discount,
    taxableAmount,
    cgst,
    sgst,
    igst,
    gstAmount,
    total,
    cost,
    profit,
  };
};

const calculateInvoiceTotals = (items) => {
  const sum = (field) =>
    roundMoney(
      items.reduce(
        (total, item) => total + item[field],
        0
      )
    );

  return {
    subtotal: sum("subtotal"),
    discountAmount: sum("discount"),
    taxableAmount: sum("taxableAmount"),
    totalCGST: sum("cgst"),
    totalSGST: sum("sgst"),
    totalIGST: sum("igst"),
    totalGST: sum("gstAmount"),
    grandTotal: sum("total"),
    totalCost: sum("cost"),
    totalProfit: sum("profit"),
  };
};

module.exports = {
  roundMoney,
  getTaxType,
  calculateItem,
  calculateInvoiceTotals,
};