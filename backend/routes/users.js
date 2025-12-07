const express = require("express");
const router = express.Router();
const { body, validationResult, query } = require("express-validator");
const DocGia = require("../models/DocGia");
const NhanVien = require("../models/NhanVien");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

router.use(authenticateToken);

// Get current user profile
router.get("/profile", async (req, res) => {
  try {
    res.json(req.user);
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Update current user profile
router.put(
  "/profile",
  [
    body("HoLot")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Họ lót is required"),
    body("Ten").optional().trim().notEmpty().withMessage("Tên is required"),
    body("DiaChi")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Địa chỉ is required"),
    body("DienThoai")
      .optional()
      .matches(/^[0-9]{10,11}$/)
      .withMessage("Valid phone number is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      let updatedUser;
      if (req.userType === "user") {
        updatedUser = await DocGia.findByIdAndUpdate(req.user._id, req.body, {
          new: true,
          runValidators: true,
        });
      } else {
        updatedUser = await NhanVien.findByIdAndUpdate(req.user._id, req.body, {
          new: true,
          runValidators: true,
        });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Admin only routes
router.use(requireAdmin);

// Get all users (readers)
router.get(
  "/readers",
  [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100"),
    query("search").optional().trim(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      let filter = {};

      if (req.query.search) {
        filter.$or = [
          { HoLot: new RegExp(req.query.search, "i") },
          { Ten: new RegExp(req.query.search, "i") },
          { Email: new RegExp(req.query.search, "i") },
          { MaDocGia: new RegExp(req.query.search, "i") },
        ];
      }

      const readers = await DocGia.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await DocGia.countDocuments(filter);

      res.json({
        readers,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalReaders: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error("Get readers error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Get all staff
router.get(
  "/staff",
  [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      const staff = await NhanVien.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await NhanVien.countDocuments({});

      res.json({
        staff,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalStaff: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error("Get staff error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Create new staff member
router.post(
  "/staff",
  [
    body("MSNV").trim().notEmpty().withMessage("MSNV is required"),
    body("HoTenNV").trim().notEmpty().withMessage("Họ tên is required"),
    body("Password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
    body("ChucVu")
      .isIn(["Admin", "Thủ thư", "Quản lý"])
      .withMessage("Invalid position"),
    body("SoDienThoai")
      .optional()
      .matches(/^[0-9]{10,11}$/)
      .withMessage("Valid phone number is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Check if MSNV exists
      const existingStaff = await NhanVien.findOne({ MSNV: req.body.MSNV });
      if (existingStaff) {
        return res.status(400).json({ error: "MSNV đã tồn tại" });
      }

      const staff = new NhanVien(req.body);
      await staff.save();

      res.status(201).json(staff);
    } catch (error) {
      console.error("Create staff error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Toggle user status
router.put("/readers/:id/status", async (req, res) => {
  try {
    const reader = await DocGia.findById(req.params.id);
    if (!reader) {
      return res.status(404).json({ error: "Reader not found" });
    }

    reader.isActive = !reader.isActive;
    await reader.save();

    res.json({
      message: `Reader ${
        reader.isActive ? "activated" : "deactivated"
      } successfully`,
      reader,
    });
  } catch (error) {
    console.error("Toggle reader status error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Toggle staff status
router.put("/staff/:id/status", async (req, res) => {
  try {
    const staff = await NhanVien.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({ error: "Staff not found" });
    }

    staff.isActive = !staff.isActive;
    await staff.save();

    res.json({
      message: `Staff ${
        staff.isActive ? "activated" : "deactivated"
      } successfully`,
      staff,
    });
  } catch (error) {
    console.error("Toggle staff status error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
