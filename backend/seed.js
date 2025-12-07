const mongoose = require("mongoose");
const NhaXuatBan = require("./models/NhaXuatBan");
const Sach = require("./models/Sach");
const NhanVien = require("./models/NhanVien");
require("dotenv").config();

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/library_management"
    );
    console.log("Connected to MongoDB");

    // Clear existing data
    await Promise.all([
      NhaXuatBan.deleteMany({}),
      Sach.deleteMany({}),
      NhanVien.deleteMany({}),
    ]);
    console.log("Cleared existing data");

    // Create default admin
    const admin = new NhanVien({
      MSNV: "ADMIN001",
      HoTenNV: "Quản Trị Viên",
      Password: process.env.ADMIN_DEFAULT_PASSWORD || "admin123456",
      ChucVu: "Admin",
      DiaChi: "Hệ thống",
      SoDienThoai: "0000000000",
    });
    await admin.save();
    console.log("Created admin account");

    // Create publishers
    const publishers = [
      {
        MaNXB: "NXB001",
        TenNXB: "Nhà Xuất Bản Giáo Dục Việt Nam",
        DiaChi: "Hà Nội, Việt Nam",
      },
      {
        MaNXB: "NXB002",
        TenNXB: "Nhà Xuất Bản Trẻ",
        DiaChi: "TP. Hồ Chí Minh, Việt Nam",
      },
      {
        MaNXB: "NXB003",
        TenNXB: "Nhà Xuất Bản Kim Đồng",
        DiaChi: "Hà Nội, Việt Nam",
      },
      {
        MaNXB: "NXB004",
        TenNXB: "Nhà Xuất Bản Văn Học",
        DiaChi: "Hà Nội, Việt Nam",
      },
      {
        MaNXB: "NXB005",
        TenNXB: "Nhà Xuất Bản Khoa Học & Kỹ Thuật",
        DiaChi: "Hà Nội, Việt Nam",
      },
    ];

    const savedPublishers = await NhaXuatBan.insertMany(publishers);
    console.log("Created publishers");

    // Create books
    const books = [
      {
        MaSach: "S001",
        TenSach: "Lập Trình Web với JavaScript",
        DonGia: 150000,
        SoQuyen: 10,
        SoQuyenHienTai: 8,
        NamXuatBan: 2023,
        MaNXB: savedPublishers[4]._id,
        TacGia: "Nguyễn Văn A",
        TheLoai: "Công Nghệ",
        MoTa: "Sách hướng dẫn lập trình web hiện đại với JavaScript",
      },
      {
        MaSach: "S002",
        TenSach: "Tôi Thấy Hoa Vàng Trên Cỏ Xanh",
        DonGia: 89000,
        SoQuyen: 15,
        SoQuyenHienTai: 12,
        NamXuatBan: 2018,
        MaNXB: savedPublishers[3]._id,
        TacGia: "Nguyễn Nhật Ánh",
        TheLoai: "Văn Học",
        MoTa: "Tiểu thuyết nổi tiếng của tác giả Nguyễn Nhật Ánh",
      },
      {
        MaSach: "S003",
        TenSach: "Dạy Con Làm Giàu Tập 1",
        DonGia: 120000,
        SoQuyen: 8,
        SoQuyenHienTai: 6,
        NamXuatBan: 2020,
        MaNXB: savedPublishers[1]._id,
        TacGia: "Robert Kiyosaki",
        TheLoai: "Kinh Tế",
        MoTa: "Cuốn sách kinh điển về tư duy tài chính",
      },
      {
        MaSach: "S004",
        TenSach: "Toán Cao Cấp A1",
        DonGia: 180000,
        SoQuyen: 20,
        SoQuyenHienTai: 15,
        NamXuatBan: 2022,
        MaNXB: savedPublishers[0]._id,
        TacGia: "GS.TS Nguyễn Văn B",
        TheLoai: "Giáo Khoa",
        MoTa: "Sách giáo khoa Toán cao cấp cho sinh viên",
      },
      {
        MaSach: "S005",
        TenSach: "Harry Potter và Hòn Đá Phù Thủy",
        DonGia: 160000,
        SoQuyen: 12,
        SoQuyenHienTai: 9,
        NamXuatBan: 2019,
        MaNXB: savedPublishers[2]._id,
        TacGia: "J.K. Rowling",
        TheLoai: "Viễn Tưởng",
        MoTa: "Tập đầu tiên của series Harry Potter",
      },
      {
        MaSach: "S006",
        TenSach: "Cơ Sở Dữ Liệu",
        DonGia: 200000,
        SoQuyen: 6,
        SoQuyenHienTai: 4,
        NamXuatBan: 2023,
        MaNXB: savedPublishers[4]._id,
        TacGia: "Trần Văn C",
        TheLoai: "Công Nghệ",
        MoTa: "Giáo trình về thiết kế và quản trị cơ sở dữ liệu",
      },
      {
        MaSach: "S007",
        TenSach: "Những Ngày Thơ Ấu",
        DonGia: 95000,
        SoQuyen: 10,
        SoQuyenHienTai: 7,
        NamXuatBan: 2021,
        MaNXB: savedPublishers[3]._id,
        TacGia: "Maxim Gorky",
        TheLoai: "Văn Học",
        MoTa: "Tác phẩm nổi tiếng của văn học Nga",
      },
      {
        MaSach: "S008",
        TenSach: "Khởi Nghiệp Tinh Gọn",
        DonGia: 140000,
        SoQuyen: 8,
        SoQuyenHienTai: 5,
        NamXuatBan: 2020,
        MaNXB: savedPublishers[1]._id,
        TacGia: "Eric Ries",
        TheLoai: "Kinh Doanh",
        MoTa: "Hướng dẫn khởi nghiệp hiệu quả",
      },
    ];

    await Sach.insertMany(books);
    console.log("Created books");

    console.log("\n=== SEED DATA COMPLETED ===");
    console.log("Admin Login:");
    console.log("MSNV: ADMIN001");
    console.log("Password: admin123456");
    console.log("\nPublishers created: 5");
    console.log("Books created: 8");
    console.log("\nYou can now start the application!");
  } catch (error) {
    console.error("Error seeding data:", error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

seedData();
