const mongoose = require("mongoose");

const theoDoiMuonSachSchema = new mongoose.Schema(
  {
    MaDocGia: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DocGia",
      required: true,
    },
    MaSach: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sach",
      required: true,
    },
    NgayMuon: {
      type: Date,
      default: Date.now,
    },
    NgayTra: {
      type: Date,
    },
    NgayPhaiTra: {
      type: Date,
      required: true,
      default: function () {
        // Mặc định cho mượn 14 ngày
        const date = new Date();
        date.setDate(date.getDate() + 14);
        return date;
      },
    },
    TrangThai: {
      type: String,
      enum: [
        "Chờ duyệt",
        "Đã duyệt",
        "Đang mượn",
        "Đã trả",
        "Quá hạn",
        "Từ chối",
      ],
      default: "Chờ duyệt",
    },
    GhiChu: {
      type: String,
      trim: true,
    },
    NguoiDuyet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NhanVien",
    },
    NgayDuyet: {
      type: Date,
    },
    PhiPhat: {
      type: Number,
      default: 0,
      min: 0,
    },
    LyDoTuChoi: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for queries
theoDoiMuonSachSchema.index({ MaDocGia: 1, TrangThai: 1 });
theoDoiMuonSachSchema.index({ MaSach: 1, TrangThai: 1 });
theoDoiMuonSachSchema.index({ NgayPhaiTra: 1, TrangThai: 1 });

// Methods
theoDoiMuonSachSchema.methods.isOverdue = function () {
  if (
    (this.TrangThai === "Đang mượn" || this.TrangThai === "Quá hạn") &&
    this.NgayPhaiTra < new Date()
  ) {
    return true;
  }
  return false;
};

theoDoiMuonSachSchema.methods.calculateFine = function (finePerDay = 5000) {
  if (this.isOverdue()) {
    const overdueDays = Math.ceil(
      (new Date() - this.NgayPhaiTra) / (1000 * 60 * 60 * 24)
    );
    return Math.max(0, overdueDays * finePerDay);
  }
  return 0;
};

theoDoiMuonSachSchema.methods.getOverdueDays = function () {
  if (this.isOverdue()) {
    return Math.ceil((new Date() - this.NgayPhaiTra) / (1000 * 60 * 60 * 24));
  }
  return 0;
};

// Static method to update overdue status
theoDoiMuonSachSchema.statics.updateOverdueStatus = async function () {
  try {
    const result = await this.updateMany(
      {
        TrangThai: "Đang mượn",
        NgayPhaiTra: { $lt: new Date() },
      },
      { TrangThai: "Quá hạn" }
    );
    console.log(`Updated ${result.modifiedCount} overdue books`);
    return result;
  } catch (error) {
    console.error("Error updating overdue status:", error);
    throw error;
  }
};

module.exports = mongoose.model("TheoDoiMuonSach", theoDoiMuonSachSchema);
