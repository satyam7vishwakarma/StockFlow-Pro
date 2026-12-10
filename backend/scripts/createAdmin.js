require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");
const connectDB = require("../config/db");

const createAdmin = async () => {
  try {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error("Admin environment variables are missing");
    }

    if (
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72 ||
      password === "ReplaceWithYourOwnStrongPassword"
    ) {
      throw new Error("Set a valid strong admin password");
    }

    await connectDB();

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log("Email already registered. No changes made.");
      return;
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: "admin",
      isActive: true,
    });

    console.log("Admin created successfully!");
    console.log("Name:", admin.name);
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);

  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();