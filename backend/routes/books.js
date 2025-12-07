const express = require("express");
const router = express.Router();
const { body, validationResult, query } = require("express-validator");
const Sach = require("../models/Sach");
const NhaXuatBan = require("../models/NhaXuatBan");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const upload = require("../middleware/upload");

// Get all books (public - for users to browse)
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
    query("theLoai").optional().trim(),
    query("tacGia").optional().trim(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Occasional auto-sync of book inventory
      const shouldSync = Math.random() < 0.2; // 20% chance
      if (shouldSync) {
        try {
          const TheoDoiMuonSach = require("../models/TheoDoiMuonSach");
          const sampleBooks = await Sach.find().limit(3); // Sync only 3 books per request

          for (const book of sampleBooks) {
            const activeBorrows = await TheoDoiMuonSach.countDocuments({
              MaSach: book._id,
              TrangThai: { $in: ["Đang mượn", "Quá hạn"] },
            });

            const correctAvailable = book.SoQuyen - activeBorrows;
            if (book.SoQuyenHienTai !== correctAvailable) {
              book.SoQuyenHienTai = Math.max(0, correctAvailable);
              await book.save();
            }
          }
        } catch (syncError) {
          console.log("Auto-sync error (non-critical):", syncError.message);
        }
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      let filter = { isActive: true };

      // Search functionality
      if (req.query.search) {
        filter.$text = { $search: req.query.search };
      }

      if (req.query.theLoai) {
        filter.TheLoai = new RegExp(req.query.theLoai, "i");
      }

      if (req.query.tacGia) {
        filter.TacGia = new RegExp(req.query.tacGia, "i");
      }

      const books = await Sach.find(filter)
        .populate("MaNXB", "TenNXB")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await Sach.countDocuments(filter);

      res.json({
        books,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalBooks: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error("Get books error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Get book by ID
router.get("/:id", async (req, res) => {
  try {
    const book = await Sach.findById(req.params.id).populate(
      "MaNXB",
      "TenNXB DiaChi"
    );

    if (!book || !book.isActive) {
      return res.status(404).json({ error: "Book not found" });
    }

    res.json(book);
  } catch (error) {
    console.error("Get book error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Admin routes - require authentication
router.use(authenticateToken);
router.use(requireAdmin);

// Create new book
router.post(
  "/",
  upload.single("HinhAnh"),
  [
    body("MaSach").trim().notEmpty().withMessage("Mã sách is required"),
    body("TenSach").trim().notEmpty().withMessage("Tên sách is required"),
    body("SoQuyen")
      .isInt({ min: 0 })
      .withMessage("Số quyển must be non-negative integer"),
    body("NamXuatBan")
      .isInt({ min: 1900, max: new Date().getFullYear() })
      .withMessage("Invalid year"),
    body("MaNXB").isMongoId().withMessage("Invalid publisher ID"),
    body("TacGia").trim().notEmpty().withMessage("Tác giả is required"),
    body("TheLoai").trim().notEmpty().withMessage("Thể loại is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Check if book code exists
      const existingBook = await Sach.findOne({ MaSach: req.body.MaSach });
      if (existingBook) {
        return res.status(400).json({ error: "Mã sách đã tồn tại" });
      }

      // Check if publisher exists
      const publisher = await NhaXuatBan.findById(req.body.MaNXB);
      if (!publisher) {
        return res.status(400).json({ error: "Nhà xuất bản không tồn tại" });
      }

      const bookData = {
        ...req.body,
        SoQuyenHienTai: req.body.SoQuyen,
      };

      // Add image path if file was uploaded
      if (req.file) {
        bookData.HinhAnh = req.file.filename;
      }

      const book = new Sach(bookData);

      await book.save();
      await book.populate("MaNXB", "TenNXB");

      res.status(201).json(book);
    } catch (error) {
      console.error("Create book error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Update book
router.put(
  "/:id",
  upload.single("HinhAnh"),
  [
    body("TenSach")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Tên sách is required"),
    body("SoQuyen")
      .optional()
      .isInt({ min: 0 })
      .withMessage("Số quyển must be non-negative integer"),
    body("NamXuatBan")
      .optional()
      .isInt({ min: 1900, max: new Date().getFullYear() })
      .withMessage("Invalid year"),
    body("MaNXB").optional().isMongoId().withMessage("Invalid publisher ID"),
    body("TacGia")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Tác giả is required"),
    body("TheLoai")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Thể loại is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const book = await Sach.findById(req.params.id);
      if (!book) {
        return res.status(404).json({ error: "Book not found" });
      }

      // Check if publisher exists (if being updated)
      if (req.body.MaNXB) {
        const publisher = await NhaXuatBan.findById(req.body.MaNXB);
        if (!publisher) {
          return res.status(400).json({ error: "Nhà xuất bản không tồn tại" });
        }
      }

      // Update SoQuyenHienTai if SoQuyen is updated
      if (req.body.SoQuyen !== undefined) {
        const difference = req.body.SoQuyen - book.SoQuyen;
        req.body.SoQuyenHienTai = book.SoQuyenHienTai + difference;

        if (req.body.SoQuyenHienTai < 0) {
          req.body.SoQuyenHienTai = 0;
        }
      }

      // Update image if new file was uploaded
      if (req.file) {
        req.body.HinhAnh = req.file.filename;
      }

      Object.assign(book, req.body);
      await book.save();
      await book.populate("MaNXB", "TenNXB");

      res.json(book);
    } catch (error) {
      console.error("Update book error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Soft delete book
router.delete("/:id", async (req, res) => {
  try {
    // Tìm sách
    const book = await Sach.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Sách không tồn tại" });
    }

    // RÀNG BUỘC 1: Kiểm tra xem sách có đang được mượn không (theo trạng thái giao dịch)
    const TheoDoiMuonSach = require("../models/TheoDoiMuonSach");
    const activeBorrowings = await TheoDoiMuonSach.countDocuments({
      MaSach: req.params.id,
      TrangThai: { $in: ["Chờ duyệt", "Đang mượn", "Quá hạn"] },
    });

    if (activeBorrowings > 0) {
      console.log(
        `Không thể xóa sách ${book.TenSach}: Có ${activeBorrowings} giao dịch đang hoạt động`
      );
      return res.status(400).json({
        error: `Không thể xóa sách đang được mượn. Hiện có ${activeBorrowings} giao dịch mượn đang hoạt động (Chờ duyệt/Đang mượn/Quá hạn). Vui lòng chờ tất cả giao dịch hoàn tất trước khi xóa.`,
      });
    }

    // RÀNG BUỘC 2: Kiểm tra số lượng sách còn lại (nếu < tổng số quyển thì có sách đang được mượn đi)
    if (book.SoQuyenHienTai < book.TongSoQuyen) {
      const borrowedCount = book.TongSoQuyen - book.SoQuyenHienTai;
      console.log(
        `Không thể xóa sách ${book.TenSach}: Có ${borrowedCount} quyển đang được mượn (${book.SoQuyenHienTai}/${book.TongSoQuyen} còn lại)`
      );
      return res.status(400).json({
        error: `Không thể xóa sách khi còn ${borrowedCount} quyển đang được mượn. Hiện chỉ còn ${book.SoQuyenHienTai}/${book.TongSoQuyen} quyển trong thư viện. Vui lòng đợi tất cả sách được trả về.`,
      });
    }

    // Chỉ soft delete khi KHÔNG có giao dịch nào đang hoạt động VÀ tất cả sách đã về thư viện
    book.isActive = false;
    await book.save();

    console.log(`Đã xóa sách ${book.TenSach} (soft delete)`);
    res.json({ message: "Xóa sách thành công" });
  } catch (error) {
    console.error("Delete book error:", error);
    res.status(500).json({ error: "Lỗi server khi xóa sách" });
  }
});

// Get all books for admin (including inactive)
router.get(
  "/admin/all",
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

      // Build filter for search
      let filter = {};
      if (req.query.search) {
        const searchRegex = new RegExp(req.query.search, "i");
        filter.$or = [
          { TenSach: searchRegex },
          { TacGia: searchRegex },
          { TheLoai: searchRegex },
          { MaSach: searchRegex },
        ];
      }

      const books = await Sach.find(filter)
        .populate("MaNXB", "TenNXB")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await Sach.countDocuments(filter);

      res.json({
        books,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalBooks: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error("Get all books error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

module.exports = router;
