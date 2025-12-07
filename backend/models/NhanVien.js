const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const nhanVienSchema = new mongoose.Schema(
  {
    MSNV: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    HoTenNV: {
      type: String,
      required: true,
      trim: true,
    },
    Password: {
      type: String,
      required: true,
      minlength: 6,
    },
    ChucVu: {
      type: String,
      required: true,
      enum: ["Admin", "Thủ thư", "Quản lý"],
      default: "Thủ thư",
    },
    DiaChi: {
      type: String,
      trim: true,
    },
    SoDienThoai: {
      type: String,
      trim: true,
      match: [/^[0-9]{10,11}$/, "Số điện thoại không hợp lệ"],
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

// Hash password before saving
nhanVienSchema.pre("save", async function (next) {
  if (!this.isModified("Password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.Password = await bcrypt.hash(this.Password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
nhanVienSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.Password);
};

// Transform output
nhanVienSchema.methods.toJSON = function () {
  const nhanVien = this.toObject();
  delete nhanVien.Password;
  return nhanVien;
};

module.exports = mongoose.model("NhanVien", nhanVienSchema);
