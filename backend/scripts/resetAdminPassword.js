require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");
const connectDB = require("../config/db");

const resetAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("Admin email or password missing");
    }

    if (
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72 ||
      password === "ReplaceWithYourOwnStrongPassword"
    ) {
      throw new Error("Set a valid strong admin password");
    }

    await connectDB();

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      throw new Error("User not found");
    }

    if (user.role !== "admin") {
      throw new Error("User is not an admin");
    }

    user.password = password;
    user.markModified("password");

    await user.save();

    console.log("Admin password reset successfully!");
    console.log("Email:", user.email);
    console.log("Role:", user.role);
    console.log("Active:", user.isActive);

  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

resetAdminPassword();