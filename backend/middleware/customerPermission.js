const customerPermission = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.role === "admin") {
    return next();
  }

  if (req.user.role !== "staff") {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({
      success: false,
      message: "Invalid request body",
    });
  }

  const restrictedFields = [
    "totalPurchases",
    "totalOrders",
    "outstandingBalance",
    "lastPurchaseDate",
    "isActive",
    "createdBy",
    "availableCredit",
  ];

  const hasRestrictedFields = restrictedFields.some(
    (field) => Object.hasOwn(body, field)
  );

  if (hasRestrictedFields) {
    return res.status(403).json({
      success: false,
      message: "You cannot modify restricted customer fields",
    });
  }

  if (req.method === "POST") {
    body.creditLimit = 0;
    body.paymentTerms = "Immediate";
  }

  if (req.method === "PUT") {
    if (
      Object.hasOwn(body, "creditLimit") ||
      Object.hasOwn(body, "paymentTerms")
    ) {
      return res.status(403).json({
        success: false,
        message: "Only admin can modify payment information",
      });
    }
  }

  next();
};

module.exports = customerPermission;