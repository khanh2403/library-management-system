const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const docGiaSchema = new mongoose.Schema(
  {
    MaDocGia: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    HoLot: {
      type: String,
      required: true,
      trim: true,
    },
    Ten: {
      type: String,
      required: true,
      trim: true,
    },
    NgaySinh: {
      type: Date,
      required: true,
    },
    Phai: {
      type: String,
      required: true,
      enum: ["Nam", "Nữ", "Khác"],
    },
    DiaChi: {
      type: String,
      required: true,
      trim: true,
    },
    DienThoai: {
      type: String,
      required: true,
      trim: true,
      match: [/^[0-9]{10,11}$/, "Số điện thoại không hợp lệ"],
    },
    Email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Email không hợp lệ",
      ],
    },
    Password: {
      type: String,
      required: true,
      minlength: 6,
    },
    NgayDangKy: {
      type: Date,
      default: Date.now,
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
docGiaSchema.pre("save", async function (next) {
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
docGiaSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.Password);
};

// Transform output
docGiaSchema.methods.toJSON = function () {
  const docGia = this.toObject();
  delete docGia.Password;
  return docGia;
};

// Virtual for full name
docGiaSchema.virtual("HoTen").get(function () {
  return `${this.HoLot} ${this.Ten}`;
});

module.exports = mongoose.model("DocGia", docGiaSchema);
