const express = require("express");
const router = express.Router();
const Sach = require("../models/Sach");
const DocGia = require("../models/DocGia");
const TheoDoiMuonSach = require("../models/TheoDoiMuonSach");

// Public stats endpoint - no auth required
router.get("/", async (req, res) => {
  try {
    // Get total active books
    const totalBooks = await Sach.countDocuments({ isActive: true });

    // Get total readers
    const totalReaders = await DocGia.countDocuments();

    // Get active borrows (Đang mượn + Quá hạn)
    const activeBorrows = await TheoDoiMuonSach.countDocuments({
      TrangThai: { $in: ["Đang mượn", "Quá hạn"] },
    });

    res.json({
      totalBooks,
      totalReaders,
      activeBorrows,
    });
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
