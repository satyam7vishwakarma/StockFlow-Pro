/* =========================================
   PRODUCT FINANCIAL DATA PROTECTION
========================================= */

const sanitizeProduct = (product, role) => {
  if (!product) return null;

  const data =
    typeof product.toObject === "function"
      ? product.toObject()
      : { ...product };

  if (role !== "admin") {
    delete data.purchasePrice;
    delete data.profit;
    delete data.inventoryValue;
    delete data.stockValue;
    delete data.potentialProfit;
  }

  return data;
};

/* =========================================
   CUSTOMER FINANCIAL DATA PROTECTION
========================================= */

const sanitizeCustomer = (customer, role) => {
  if (!customer) return null;

  const data =
    typeof customer.toObject === "function"
      ? customer.toObject()
      : { ...customer };

  if (role !== "admin") {
    delete data.creditLimit;
    delete data.outstandingBalance;
    delete data.availableCredit;
    delete data.totalPurchases;
    delete data.paymentTerms;
  }

  return data;
};

/* =========================================
   MULTIPLE PRODUCTS
========================================= */

const sanitizeProducts = (products, role) => {
  return products.map((product) =>
    sanitizeProduct(product, role)
  );
};

/* =========================================
   MULTIPLE CUSTOMERS
========================================= */

const sanitizeCustomers = (customers, role) => {
  return customers.map((customer) =>
    sanitizeCustomer(customer, role)
  );
};

module.exports = {
  sanitizeProduct,
  sanitizeProducts,
  sanitizeCustomer,
  sanitizeCustomers,
};