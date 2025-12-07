const express = require("express");
const router = express.Router();
const { body, validationResult, query } = require("express-validator");
const NhaXuatBan = require("../models/NhaXuatBan");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

// Get all publishers (public)
router.get(
  "/",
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
        filter.TenNXB = new RegExp(req.query.search, "i");
      }

      const publishers = await NhaXuatBan.find(filter)
        .sort({ TenNXB: 1 })
        .skip(skip)
        .limit(limit);

      const total = await NhaXuatBan.countDocuments(filter);

      res.json({
        publishers,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalPublishers: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error("Get publishers error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Get publisher by ID
router.get("/:id", async (req, res) => {
  try {
    const publisher = await NhaXuatBan.findById(req.params.id);

    if (!publisher) {
      return res.status(404).json({ error: "Publisher not found" });
    }

    res.json(publisher);
  } catch (error) {
    console.error("Get publisher error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Admin routes
router.use(authenticateToken);
router.use(requireAdmin);

// Create publisher
router.post(
  "/",
  [
    body("MaNXB").trim().notEmpty().withMessage("Mã NXB is required"),
    body("TenNXB").trim().notEmpty().withMessage("Tên NXB is required"),
    body("DiaChi").trim().notEmpty().withMessage("Địa chỉ is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Check if publisher code exists
      const existingPublisher = await NhaXuatBan.findOne({
        MaNXB: req.body.MaNXB,
      });
      if (existingPublisher) {
        return res.status(400).json({ error: "Mã NXB đã tồn tại" });
      }

      const publisher = new NhaXuatBan(req.body);
      await publisher.save();

      res.status(201).json(publisher);
    } catch (error) {
      console.error("Create publisher error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Update publisher
router.put(
  "/:id",
  [
    body("TenNXB")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Tên NXB is required"),
    body("DiaChi")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Địa chỉ is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const publisher = await NhaXuatBan.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!publisher) {
        return res.status(404).json({ error: "Publisher not found" });
      }

      res.json(publisher);
    } catch (error) {
      console.error("Update publisher error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Delete publisher
router.delete("/:id", async (req, res) => {
  try {
    const publisher = await NhaXuatBan.findById(req.params.id);

    if (!publisher) {
      return res.status(404).json({ error: "Nhà xuất bản không tồn tại" });
    }

    // RÀNG BUỘC: Kiểm tra xem NXB có đang có sách liên kết không
    const Sach = require("../models/Sach");
    const bookCount = await Sach.countDocuments({ MaNXB: req.params.id });

    if (bookCount > 0) {
      return res.status(400).json({
        error: `Không thể xóa nhà xuất bản đang có ${bookCount} đầu sách. Vui lòng xóa hoặc chuyển sách sang NXB khác trước.`,
      });
    }

    await NhaXuatBan.findByIdAndDelete(req.params.id);

    res.json({ message: "Xóa nhà xuất bản thành công" });
  } catch (error) {
    console.error("Delete publisher error:", error);
    res.status(500).json({ error: "Lỗi server khi xóa nhà xuất bản" });
  }
});

module.exports = router;
