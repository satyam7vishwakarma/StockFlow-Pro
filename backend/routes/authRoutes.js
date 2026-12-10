
const express = require("express");
const mongoose = require("mongoose");

const User = require("../models/User");

const {
  login,
  getMe,
} = require("../controllers/authController");

const {
  protect,
  isAdmin,
} = require("../middleware/authMiddleware");

const router = express.Router();

/* ==========================================
   REGISTER - ADMIN APPROVAL REQUIRED
========================================== */

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (
      !cleanName ||
      cleanName.length > 100 ||
      cleanEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid name and email",
      });
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters and at most 72 bytes",
      });
    }

    const existingUser = await User.findOne({
      email: cleanEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    await User.create({
      name: cleanName,
      email: cleanEmail,
      password,
      role: "staff",
      isActive: false,
    });

    return res.status(201).json({
      success: true,
      pendingApproval: true,
      message: "Registration successful. Waiting for admin approval.",
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details",
      });
    }

    console.error("Registration error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
});

/* ==========================================
   LOGIN AND PROFILE
========================================== */

router.post("/login", login);

router.get("/me", protect, getMe);

/* ==========================================
   GET ALL USERS - ADMIN ONLY
========================================== */

router.get("/users", protect, isAdmin, async (req, res) => {
  try {
    const users = await User.find()
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    return res.json({
      success: true,
      users,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
});

/* ==========================================
   APPROVE / DEACTIVATE STAFF
========================================== */

router.patch(
  "/users/:id/status",
  protect,
  isAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { isActive } = req.body || {};

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid user ID",
        });
      }

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Invalid account status",
        });
      }

      const user = await User.findOneAndUpdate(
        {
          _id: id,
          role: "staff",
        },
        {
          $set: { isActive },
        },
        {
          new: true,
          runValidators: true,
        }
      ).select("name email role isActive createdAt");

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Staff account not found",
        });
      }

      return res.json({
        success: true,
        message: isActive
          ? "Staff account approved"
          : "Staff account deactivated",
        user,
      });

    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to update user status",
      });
    }
  }
);

module.exports = router;
