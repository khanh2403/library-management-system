const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const NhanVien = require("../models/NhanVien");
const DocGia = require("../models/DocGia");

// Generate JWT token
const generateToken = (user, type) => {
  return jwt.sign({ id: user._id, type }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

// Admin Login
router.post(
  "/admin/login",
  [
    body("MSNV").trim().notEmpty().withMessage("MSNV is required"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { MSNV, password } = req.body;

      const admin = await NhanVien.findOne({ MSNV, isActive: true });
      if (!admin) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValidPassword = await admin.comparePassword(password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = generateToken(admin, "admin");

      res.json({
        token,
        user: admin,
        type: "admin",
      });
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// User Register
router.post(
  "/user/register",
  [
    body("HoLot").trim().notEmpty().withMessage("Họ lót is required"),
    body("Ten").trim().notEmpty().withMessage("Tên is required"),
    body("Email").isEmail().withMessage("Valid email is required"),
    body("Password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
    body("NgaySinh").isISO8601().withMessage("Valid birth date is required"),
    body("Phai").isIn(["Nam", "Nữ", "Khác"]).withMessage("Invalid gender"),
    body("DiaChi").trim().notEmpty().withMessage("Địa chỉ is required"),
    body("DienThoai")
      .matches(/^[0-9]{10,11}$/)
      .withMessage("Valid phone number is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Check if email already exists
      const existingUser = await DocGia.findOne({ Email: req.body.Email });
      if (existingUser) {
        return res.status(400).json({ error: "Email đã được sử dụng" });
      }

      // Auto-generate MaDocGia
      const lastDocGia = await DocGia.findOne().sort({ MaDocGia: -1 }).limit(1);
      let newMaDocGia = "DG001";

      if (lastDocGia && lastDocGia.MaDocGia) {
        const lastNumber = parseInt(lastDocGia.MaDocGia.substring(2));
        const nextNumber = lastNumber + 1;
        newMaDocGia = "DG" + String(nextNumber).padStart(3, "0");
      }

      const user = new DocGia({
        ...req.body,
        MaDocGia: newMaDocGia,
      });
      await user.save();

      const token = generateToken(user, "user");

      res.status(201).json({
        token,
        user,
        type: "user",
      });
    } catch (error) {
      console.error("User register error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// User Login
router.post(
  "/user/login",
  [
    body("email").isEmail().withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      const user = await DocGia.findOne({
        Email: email.toLowerCase(),
        isActive: true,
      });
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValidPassword = await user.comparePassword(password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = generateToken(user, "user");

      res.json({
        token,
        user,
        type: "user",
      });
    } catch (error) {
      console.error("User login error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Create default admin (for setup)
router.post("/setup/admin", async (req, res) => {
  try {
    const existingAdmin = await NhanVien.findOne({});
    if (existingAdmin) {
      return res.status(400).json({ error: "Admin already exists" });
    }

    const admin = new NhanVien({
      MSNV: "ADMIN001",
      HoTenNV: "Administrator",
      Password: process.env.ADMIN_DEFAULT_PASSWORD || "admin123456",
      ChucVu: "Admin",
      DiaChi: "Hệ thống",
      SoDienThoai: "0000000000",
    });

    await admin.save();

    res.json({ message: "Default admin created successfully" });
  } catch (error) {
    console.error("Setup admin error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
