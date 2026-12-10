require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");

async function testRollback() {
  let session;

  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected Successfully");

    const product = await Product.findOne({
      isActive: true,
      sku: /^TEST-/,
    }).sort({ createdAt: -1 });

    if (!product) {
      throw new Error("Security test product not found");
    }

    const originalStock = product.stock;

    const originalMovements =
      await StockMovement.countDocuments({
        product: product._id,
      });

    console.log("Product:", product.name);
    console.log("Original Stock:", originalStock);
    console.log("Original Movements:", originalMovements);

    session = await mongoose.startSession();

    let expectedFailure = false;

    try {
      await session.withTransaction(async () => {
        const testProduct = await Product.findById(
          product._id
        ).session(session);

        testProduct.stock += 50;

        await testProduct.save({ session });

        console.log(
          "Temporary Stock:",
          testProduct.stock
        );

        // Intentionally create an invalid movement.
        // Quantity zero violates model validation.

        const movement = new StockMovement({
          product: testProduct._id,
          productName: testProduct.name,
          sku: testProduct.sku,
          movementType: "STOCK_IN",
          reason: "OTHER",
          quantity: 0,
          previousStock: originalStock,
          newStock: testProduct.stock,
          unit: testProduct.unit,
          purchasePrice: testProduct.purchasePrice,
          sellingPrice: testProduct.sellingPrice,
          performedBy: testProduct.createdBy,
          notes: "Intentional rollback test",
        });

        await movement.save({ session });

        // Safety guard: never commit test changes.
        throw new Error("Unexpected validation success");
      });
    } catch (error) {
      if (
        error.name === "ValidationError" &&
        error.errors?.quantity
      ) {
        expectedFailure = true;

        console.log(
          "Intentional validation failure detected"
        );

        console.log("Transaction aborted");
      } else {
        throw error;
      }
    }

    const updatedProduct = await Product.findById(
      product._id
    );

    const updatedMovements =
      await StockMovement.countDocuments({
        product: product._id,
      });

    console.log("------------------------------");

    console.log(
      "Stock After Rollback:",
      updatedProduct.stock
    );

    console.log(
      "Movements After Rollback:",
      updatedMovements
    );

    if (
      expectedFailure &&
      updatedProduct.stock === originalStock &&
      updatedMovements === originalMovements
    ) {
      console.log("ROLLBACK TEST PASSED");
    } else {
      throw new Error("ROLLBACK TEST FAILED");
    }

  } catch (error) {
    console.error("Test Error:", error.message);
    process.exitCode = 1;

  } finally {
    if (session) {
      await session.endSession();
    }

    await mongoose.disconnect();

    console.log("MongoDB Disconnected");
  }
}

testRollback();
