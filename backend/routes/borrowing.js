const express = require("express");
const router = express.Router();
const { body, validationResult, query } = require("express-validator");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach");
const Sach = require("../models/Sach");
const DocGia = require("../models/DocGia");
const {
  authenticateToken,
  requireAdmin,
  requireUser,
} = require("../middleware/auth");

// User routes
router.use(authenticateToken);

// User: Create borrow request
router.post(
  "/request",
  requireUser,
  [
    body("MaSach").isMongoId().withMessage("Invalid book ID"),
    body("GhiChu").optional().trim(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { MaSach, GhiChu } = req.body;

      // Check if book exists and is available
      const book = await Sach.findById(MaSach);
      if (!book || !book.isActive) {
        return res.status(404).json({ error: "Book not found" });
      }

      if (!book.isAvailable()) {
        return res.status(400).json({ error: "Book is not available" });
      }

      // Check if user has any pending or overdue books
      const pendingOrOverdue = await TheoDoiMuonSach.countDocuments({
        MaDocGia: req.user._id,
        TrangThai: { $in: ["Chờ duyệt", "Đang mượn", "Quá hạn"] },
      });

      if (pendingOrOverdue >= 3) {
        return res
          .status(400)
          .json({ error: "Bạn đã có quá nhiều sách đang mượn hoặc chờ duyệt" });
      }

      // Check if user already has this book
      const existingRequest = await TheoDoiMuonSach.findOne({
        MaDocGia: req.user._id,
        MaSach,
        TrangThai: { $in: ["Chờ duyệt", "Đã duyệt", "Đang mượn"] },
      });

      if (existingRequest) {
        return res
          .status(400)
          .json({ error: "Bạn đã có yêu cầu mượn sách này" });
      }

      const borrowRequest = new TheoDoiMuonSach({
        MaDocGia: req.user._id,
        MaSach,
        GhiChu,
      });

      await borrowRequest.save();
      await borrowRequest.populate([
        { path: "MaSach", select: "TenSach TacGia" },
        { path: "MaDocGia", select: "HoLot Ten Email" },
      ]);

      res.status(201).json(borrowRequest);
    } catch (error) {
      console.error("Create borrow request error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// User: Get my borrow history
router.get(
  "/my-history",
  requireUser,
  [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100"),
    query("status")
      .optional()
      .isIn([
        "Chờ duyệt",
        "Đã duyệt",
        "Đang mượn",
        "Đã trả",
        "Quá hạn",
        "Từ chối",
      ]),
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

      let filter = { MaDocGia: req.user._id };

      if (req.query.status) {
        filter.TrangThai = req.query.status;
      }

      const borrowHistory = await TheoDoiMuonSach.find(filter)
        .populate("MaSach", "TenSach TacGia TheLoai")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await TheoDoiMuonSach.countDocuments(filter);

      res.json({
        borrowHistory,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalRecords: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error("Get borrow history error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// User: Cancel pending request
router.delete("/cancel/:id", requireUser, async (req, res) => {
  try {
    const borrowRequest = await TheoDoiMuonSach.findOne({
      _id: req.params.id,
      MaDocGia: req.user._id,
      TrangThai: "Chờ duyệt",
    });

    if (!borrowRequest) {
      return res
        .status(404)
        .json({ error: "Request not found or cannot be cancelled" });
    }

    await TheoDoiMuonSach.findByIdAndDelete(req.params.id);

    res.json({ message: "Request cancelled successfully" });
  } catch (error) {
    console.error("Cancel request error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Admin: Sync book inventory (fix book counts after manual DB changes)
router.post("/admin/sync-inventory", async (req, res) => {
  try {
    console.log("🔄 Syncing book inventory...");

    const Sach = require("../models/Sach");
    const books = await Sach.find();
    let updatedBooks = 0;

    for (const book of books) {
      // Count current active borrows for this book
      const activeBorrows = await TheoDoiMuonSach.countDocuments({
        MaSach: book._id,
        TrangThai: { $in: ["Đang mượn", "Quá hạn"] },
      });

      // Calculate correct available quantity
      const correctAvailable = book.SoQuyen - activeBorrows;

      if (book.SoQuyenHienTai !== correctAvailable) {
        console.log(
          `📚 Fixing ${book.TenSach}: ${book.SoQuyenHienTai} -> ${correctAvailable}`
        );
        book.SoQuyenHienTai = Math.max(0, correctAvailable);
        await book.save();
        updatedBooks++;
      }
    }

    res.json({
      message: "Book inventory synced successfully",
      updatedBooks,
      totalBooks: books.length,
    });
  } catch (error) {
    console.error("Sync inventory error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Admin: Update overdue status
router.post("/admin/update-overdue", async (req, res) => {
  try {
    console.log("🔄 Manually updating overdue status...");

    const result = await TheoDoiMuonSach.updateOverdueStatus();

    // Get updated stats
    const overdueCount = await TheoDoiMuonSach.countDocuments({
      TrangThai: "Quá hạn",
    });

    const overdueRecords = await TheoDoiMuonSach.find({
      TrangThai: "Quá hạn",
    }).populate([
      { path: "MaSach", select: "TenSach TacGia MaSach" },
      { path: "MaDocGia", select: "HoLot Ten Email MaDocGia" },
    ]);

    res.json({
      message: "Overdue status updated successfully",
      updated: result.modifiedCount,
      overdueCount,
      overdueRecords,
    });
  } catch (error) {
    console.error("Update overdue error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Middleware to auto-update overdue status
const autoUpdateOverdue = async (req, res, next) => {
  try {
    // Auto update overdue status before processing requests
    await TheoDoiMuonSach.updateOverdueStatus();
    next();
  } catch (error) {
    console.error("Auto update overdue error:", error);
    next(); // Continue even if update fails
  }
};

// Admin routes
router.use(requireAdmin);
router.use(autoUpdateOverdue); // Apply auto-update to all admin routes

// DEBUG: Simple test endpoint without model
router.get("/admin/debug2", async (req, res) => {
  try {
    console.log("🔧 DEBUG2 ENDPOINT CALLED");

    const mongoose = require("mongoose");
    const db = mongoose.connection.db;
    const collection = db.collection("theodoimuonsaches");

    // Test direct collection access
    const directCount = await collection.countDocuments();
    console.log("📦 Direct collection count:", directCount);

    const directDocs = await collection.find({}).toArray();
    console.log("📦 Direct docs:", directDocs.length);

    const pendingDocs = await collection
      .find({ TrangThai: "Chờ duyệt" })
      .toArray();
    console.log("📦 Pending docs:", pendingDocs.length);

    res.json({
      directCollection: {
        count: directCount,
        docs: directDocs,
        pendingCount: pendingDocs.length,
        pendingDocs: pendingDocs,
      },
    });
  } catch (error) {
    console.error("Debug error:", error);
    res.status(500).json({ error: error.message });
  }
});

// DEBUG: Simple test endpoint
router.get("/admin/debug", async (req, res) => {
  try {
    console.log("🔧 DEBUG ENDPOINT CALLED");

    // Test direct collection access
    const directCount = await TheoDoiMuonSach.collection.countDocuments();
    console.log("📦 Direct collection count:", directCount);

    const directDocs = await TheoDoiMuonSach.collection.find({}).toArray();
    console.log(
      "📦 Direct docs:",
      directDocs.length,
      directDocs.map((d) => ({
        id: d._id,
        status: d.TrangThai,
        created: d.createdAt,
      }))
    );

    // Test model access
    const modelCount = await TheoDoiMuonSach.countDocuments();
    console.log("📋 Model count:", modelCount);

    const modelDocs = await TheoDoiMuonSach.find({}).lean();
    console.log(
      "📋 Model docs:",
      modelDocs.length,
      modelDocs.map((d) => ({
        id: d._id,
        status: d.TrangThai,
        created: d.createdAt,
      }))
    );

    res.json({
      directCollection: { count: directCount, docs: directDocs },
      modelAccess: { count: modelCount, docs: modelDocs },
    });
  } catch (error) {
    console.error("Debug error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Admin: Get all borrow requests
router.get(
  "/admin/requests",
  [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100"),
    query("status")
      .optional()
      .isIn([
        "Chờ duyệt",
        "Đã duyệt",
        "Đang mượn",
        "Đã trả",
        "Quá hạn",
        "Từ chối",
      ]),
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

      if (req.query.status) {
        filter.TrangThai = req.query.status;
      }

      console.log("🔍 Admin requests filter:", filter);

      // First get raw data without populate
      const rawRequests = await TheoDoiMuonSach.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      console.log(`📊 Raw requests found: ${rawRequests.length}`);
      if (rawRequests.length > 0) {
        console.log("📋 Raw request sample:", {
          id: rawRequests[0]._id,
          status: rawRequests[0].TrangThai,
          maDocGia: rawRequests[0].MaDocGia,
          maSach: rawRequests[0].MaSach,
        });
      }

      // Try populate separately
      const requests = await TheoDoiMuonSach.find(filter)
        .populate([
          { path: "MaSach", select: "TenSach TacGia MaSach" },
          { path: "MaDocGia", select: "HoLot Ten Email MaDocGia" },
          { path: "NguoiDuyet", select: "HoTenNV MSNV" },
        ])
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Add fine calculation for each request
      const requestsWithFines = requests.map((request) => {
        const requestObj = request.toObject();
        if (request.TrangThai === "Quá hạn" || request.isOverdue()) {
          requestObj.calculatedFine = request.calculateFine();
          requestObj.overdueDays = request.getOverdueDays();
        } else {
          requestObj.calculatedFine = 0;
          requestObj.overdueDays = 0;
        }
        return requestObj;
      });

      const total = await TheoDoiMuonSach.countDocuments(filter);

      console.log(
        `📊 Populated requests found: ${requests.length} (total: ${total})`
      );
      console.log(
        "📋 Populated request sample:",
        requests[0]
          ? {
              id: requests[0]._id,
              status: requests[0].TrangThai,
              maDocGia: requests[0].MaDocGia,
              maSach: requests[0].MaSach,
            }
          : "No requests found"
      );

      res.json({
        requests: requestsWithFines,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalRecords: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error("Get borrow requests error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Admin: Approve borrow request
router.post(
  "/admin/approve/:id",
  [
    body("NgayPhaiTra")
      .optional()
      .isISO8601()
      .withMessage("Invalid return date"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const borrowRequest = await TheoDoiMuonSach.findOne({
        _id: req.params.id,
        TrangThai: "Chờ duyệt",
      });

      if (!borrowRequest) {
        return res
          .status(404)
          .json({ error: "Yêu cầu không tồn tại hoặc đã được xử lý" });
      }

      const book = await Sach.findById(borrowRequest.MaSach);

      // RÀNG BUỘC 1: Kiểm tra sách có tồn tại và đang hoạt động
      if (!book || !book.isActive) {
        return res
          .status(400)
          .json({ error: "Sách không tồn tại hoặc đã bị xóa" });
      }

      // RÀNG BUỘC 2: Kiểm tra số lượng sách còn sẵn
      if (!book.isAvailable() || book.SoQuyenHienTai <= 0) {
        return res.status(400).json({
          error: `Sách không còn sẵn. Số lượng hiện tại: ${book.SoQuyenHienTai}/${book.SoQuyen}`,
        });
      }

      // RÀNG BUỘC 3: Kiểm tra ngày phải trả phải sau ngày hiện tại
      if (req.body.NgayPhaiTra) {
        const returnDate = new Date(req.body.NgayPhaiTra);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (returnDate <= today) {
          return res.status(400).json({
            error: "Ngày phải trả phải sau ngày hôm nay",
          });
        }
      }

      // Update book availability
      book.borrowBook();
      await book.save();

      // Update borrow request
      borrowRequest.TrangThai = "Đang mượn";
      borrowRequest.NguoiDuyet = req.user._id;
      borrowRequest.NgayDuyet = new Date();

      if (req.body.NgayPhaiTra) {
        borrowRequest.NgayPhaiTra = new Date(req.body.NgayPhaiTra);
      }

      await borrowRequest.save();
      await borrowRequest.populate([
        { path: "MaSach", select: "TenSach TacGia MaSach" },
        { path: "MaDocGia", select: "HoLot Ten Email MaDocGia" },
        { path: "NguoiDuyet", select: "HoTenNV MSNV" },
      ]);

      res.json(borrowRequest);
    } catch (error) {
      console.error("Approve request error:", error);
      res.status(500).json({ error: "Lỗi server khi duyệt yêu cầu" });
    }
  }
);

// Admin: Reject borrow request
router.post(
  "/admin/reject/:id",
  [
    body("LyDoTuChoi")
      .trim()
      .notEmpty()
      .withMessage("Reason for rejection is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const borrowRequest = await TheoDoiMuonSach.findOne({
        _id: req.params.id,
        TrangThai: "Chờ duyệt",
      });

      if (!borrowRequest) {
        return res
          .status(404)
          .json({ error: "Request not found or already processed" });
      }

      borrowRequest.TrangThai = "Từ chối";
      borrowRequest.LyDoTuChoi = req.body.LyDoTuChoi;
      borrowRequest.NguoiDuyet = req.user._id;
      borrowRequest.NgayDuyet = new Date();

      await borrowRequest.save();
      await borrowRequest.populate([
        { path: "MaSach", select: "TenSach TacGia MaSach" },
        { path: "MaDocGia", select: "HoLot Ten Email MaDocGia" },
        { path: "NguoiDuyet", select: "HoTenNV MSNV" },
      ]);

      res.json(borrowRequest);
    } catch (error) {
      console.error("Reject request error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Admin: Mark book as returned
router.post(
  "/admin/return/:id",
  [
    body("PhiPhat").optional().isNumeric().withMessage("Fine must be numeric"),
    body("GhiChu").optional().trim(),
    body("NgayTraThucTe")
      .optional()
      .isISO8601()
      .withMessage("Invalid return date"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const borrowRequest = await TheoDoiMuonSach.findOne({
        _id: req.params.id,
        TrangThai: { $in: ["Đang mượn", "Quá hạn"] },
      }).populate("MaSach");

      if (!borrowRequest) {
        return res.status(404).json({
          error: "Không tìm thấy giao dịch mượn sách hoặc sách đã được trả",
        });
      }

      // RÀNG BUỘC 1: Kiểm tra ngày trả thực tế
      const returnDate = req.body.NgayTraThucTe
        ? new Date(req.body.NgayTraThucTe)
        : new Date();
      const borrowDate = borrowRequest.NgayDuyet || borrowRequest.createdAt;
      const today = new Date();

      // Ngày trả không thể trước ngày mượn
      if (returnDate < borrowDate) {
        return res.status(400).json({
          error: "Ngày trả không thể trước ngày mượn",
        });
      }

      // Ngày trả không thể là tương lai
      if (returnDate > today) {
        return res.status(400).json({
          error: "Ngày trả không thể là tương lai",
        });
      }

      const book = await Sach.findById(borrowRequest.MaSach);
      if (!book) {
        return res.status(404).json({ error: "Sách không tồn tại" });
      }

      // RÀNG BUỘC 2: Kiểm tra và cập nhật số lượng sách
      if (book.SoQuyenHienTai >= book.SoQuyen) {
        return res.status(400).json({
          error: `Số lượng sách hiện tại (${book.SoQuyenHienTai}) đã đạt tối đa (${book.SoQuyen}). Có thể có lỗi dữ liệu.`,
        });
      }

      // Update book availability
      book.returnBook();
      await book.save();

      // RÀNG BUỘC 3: Tự động tính phí phạt nếu trả trễ
      let calculatedFine = 0;
      let overdueDays = 0;

      if (returnDate > borrowRequest.NgayPhaiTra) {
        // Tính số ngày trễ
        const diffTime = Math.abs(returnDate - borrowRequest.NgayPhaiTra);
        overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        // Phí phạt: 5,000 VNĐ/ngày
        calculatedFine = overdueDays * 5000;

        console.log(
          `📊 Sách trả trễ ${overdueDays} ngày. Phí phạt: ${calculatedFine.toLocaleString(
            "vi-VN"
          )} VNĐ`
        );
      } else {
        console.log("✅ Sách trả đúng hạn. Không có phí phạt.");
      }

      // Use provided fine or auto-calculated fine
      const finalFine =
        req.body.PhiPhat !== undefined ? req.body.PhiPhat : calculatedFine;

      // Update borrow request
      borrowRequest.TrangThai = "Đã trả";
      borrowRequest.NgayTra = returnDate;
      borrowRequest.PhiPhat = finalFine;

      console.log(
        `💰 Phí phạt áp dụng: ${finalFine.toLocaleString("vi-VN")} VNĐ`
      );

      if (req.body.GhiChu) {
        borrowRequest.GhiChu = req.body.GhiChu;
      }

      await borrowRequest.save();
      await borrowRequest.populate([
        { path: "MaSach", select: "TenSach TacGia MaSach" },
        { path: "MaDocGia", select: "HoLot Ten Email MaDocGia" },
        { path: "NguoiDuyet", select: "HoTenNV MSNV" },
      ]);

      res.json(borrowRequest);
    } catch (error) {
      console.error("Return book error:", error);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Admin: Get statistics with overdue details
router.get("/admin/stats", async (req, res) => {
  try {
    const totalRequests = await TheoDoiMuonSach.countDocuments();
    const pendingRequests = await TheoDoiMuonSach.countDocuments({
      TrangThai: "Chờ duyệt",
    });
    const activeBorrows = await TheoDoiMuonSach.countDocuments({
      TrangThai: "Đang mượn",
    });
    const overdueBorrows = await TheoDoiMuonSach.countDocuments({
      TrangThai: "Quá hạn",
    });
    const completedBorrows = await TheoDoiMuonSach.countDocuments({
      TrangThai: "Đã trả",
    });

    console.log("📈 Stats Debug:");
    console.log("- Total requests:", totalRequests);
    console.log("- Pending (Chờ duyệt):", pendingRequests);
    console.log("- Active (Đang mượn):", activeBorrows);
    console.log("- Overdue (Quá hạn):", overdueBorrows);
    console.log("- Completed (Đã trả):", completedBorrows);

    // Get overdue records with calculated fines
    const overdueRecords = await TheoDoiMuonSach.find({
      TrangThai: "Quá hạn",
    }).populate([
      { path: "MaSach", select: "TenSach TacGia" },
      { path: "MaDocGia", select: "HoLot Ten Email" },
    ]);

    // Add calculated fine info to overdue records
    const overdueWithFines = overdueRecords.map((record) => {
      const overdueDays = record.getOverdueDays();
      const calculatedFine = record.calculateFine();
      return {
        ...record.toObject(),
        overdueDays,
        calculatedFine,
      };
    });

    const recentActivity = await TheoDoiMuonSach.find()
      .populate([
        { path: "MaSach", select: "TenSach" },
        { path: "MaDocGia", select: "HoLot Ten" },
      ])
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      statistics: {
        totalRequests,
        pendingRequests,
        activeBorrows,
        overdueBorrows,
        completedBorrows,
      },
      overdueDetails: overdueWithFines,
      recentActivity,
    });
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
