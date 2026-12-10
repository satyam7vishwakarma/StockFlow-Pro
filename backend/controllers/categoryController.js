const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");

// Common error handler
const handleError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Category already exists",
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error(error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

/* =========================================
   CREATE CATEGORY
========================================= */

exports.createCategory = async (req, res) => {
  try {
    const {
      name,
      description = "",
      image = "",
    } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const category = await Category.create({
      name: name.trim(),
      description,
      image,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET ALL CATEGORIES
========================================= */

exports.getCategories = async (req, res) => {
  try {
    const { search } = req.query;

    const filter = {
      isActive: true,
    };

    // Search category
    if (
      typeof search === "string" &&
      search.trim()
    ) {
      const safeSearch = search
        .trim()
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = {
        $regex: safeSearch,
        $options: "i",
      };
    }

    const [categories, productCounts] =
      await Promise.all([
        Category.find(filter).sort({ name: 1 }),

        Product.aggregate([
          {
            $match: {
              isActive: true,
            },
          },
          {
            $group: {
              _id: "$category",
              count: { $sum: 1 },
            },
          },
        ]),
      ]);

    const countMap = new Map(
      productCounts.map((item) => [
        item._id,
        item.count,
      ])
    );

    const result = categories.map((category) => ({
      ...category.toObject(),

      productCount:
        countMap.get(category.name) || 0,
    }));

    return res.status(200).json({
      success: true,
      total: result.length,
      categories: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   GET SINGLE CATEGORY
========================================= */

exports.getCategoryById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const category = await Category.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const productCount =
      await Product.countDocuments({
        category: category.name,
        isActive: true,
      });

    return res.status(200).json({
      success: true,
      category: {
        ...category.toObject(),
        productCount,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   UPDATE CATEGORY
========================================= */

exports.updateCategory = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const category = await Category.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const {
      name,
      description,
      image,
    } = req.body || {};

    // Update category name
    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        !name.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Category name is required",
        });
      }

      const newName = name.trim();

      if (newName !== category.name) {
        const linkedProducts =
          await Product.countDocuments({
            category: category.name,
            isActive: true,
          });

        if (linkedProducts > 0) {
          return res.status(409).json({
            success: false,
            message:
              "Cannot rename category with linked products",
          });
        }

        category.name = newName;
      }
    }

    // Update description
    if (description !== undefined) {
      category.description = description;
    }

    // Update image
    if (image !== undefined) {
      category.image = image;
    }

    // Save also triggers slug generation
    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   DELETE CATEGORY
========================================= */

exports.deleteCategory = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const category = await Category.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // Check linked products
    const productCount =
      await Product.countDocuments({
        category: category.name,
        isActive: true,
      });

    if (productCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete category containing products",
        productCount,
      });
    }

    // Soft delete
    category.isActive = false;

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/* =========================================
   CATEGORY STATISTICS
========================================= */

exports.getCategoryStats = async (req, res) => {
  try {
    const [totalCategories, productCounts] =
      await Promise.all([
        Category.countDocuments({
          isActive: true,
        }),

        Product.aggregate([
          {
            $match: {
              isActive: true,
            },
          },
          {
            $group: {
              _id: "$category",
              count: { $sum: 1 },
            },
          },
          {
            $lookup: {
              from: Category.collection.name,
              localField: "_id",
              foreignField: "name",
              as: "categoryDetails",
            },
          },
          {
            $match: {
              "categoryDetails.isActive": true,
            },
          },
        ]),
      ]);

    const categoriesWithProducts =
      productCounts.length;

    const emptyCategories = Math.max(
      0,
      totalCategories - categoriesWithProducts
    );

    return res.status(200).json({
      success: true,
      stats: {
        totalCategories,
        categoriesWithProducts,
        emptyCategories,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};