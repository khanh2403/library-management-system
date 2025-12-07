const mongoose = require("mongoose");

const sachSchema = new mongoose.Schema(
  {
    MaSach: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    TenSach: {
      type: String,
      required: true,
      trim: true,
    },
    SoQuyen: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    SoQuyenHienTai: {
      type: Number,
      required: true,
      min: 0,
      default: function () {
        return this.SoQuyen;
      },
    },
    NamXuatBan: {
      type: Number,
      required: true,
      min: 1900,
      max: new Date().getFullYear(),
    },
    MaNXB: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NhaXuatBan",
      required: true,
    },
    NguonGoc: {
      type: String,
      enum: ["Mua", "Tặng", "Trao đổi"],
      default: "Mua",
    },
    TacGia: {
      type: String,
      required: true,
      trim: true,
    },
    TheLoai: {
      type: String,
      required: true,
      trim: true,
    },
    MoTa: {
      type: String,
      trim: true,
    },
    HinhAnh: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for search
sachSchema.index({ TenSach: "text", TacGia: "text", TheLoai: "text" });

// Validation
sachSchema.pre("save", function (next) {
  if (this.SoQuyenHienTai > this.SoQuyen) {
    next(new Error("Số quyển hiện tại không thể lớn hơn tổng số quyển"));
  }
  next();
});

// Methods
sachSchema.methods.isAvailable = function () {
  return this.SoQuyenHienTai > 0 && this.isActive;
};

sachSchema.methods.borrowBook = function () {
  if (this.SoQuyenHienTai > 0) {
    this.SoQuyenHienTai -= 1;
    return true;
  }
  return false;
};

sachSchema.methods.returnBook = function () {
  if (this.SoQuyenHienTai < this.SoQuyen) {
    this.SoQuyenHienTai += 1;
    return true;
  }
  return false;
};

module.exports = mongoose.model("Sach", sachSchema);
