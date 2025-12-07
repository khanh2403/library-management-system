const jwt = require("jsonwebtoken");
const NhanVien = require("../models/NhanVien");
const DocGia = require("../models/DocGia");

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "Access token required" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type === "admin") {
      const user = await NhanVien.findById(decoded.id);
      if (!user || !user.isActive) {
        return res
          .status(401)
          .json({ error: "Invalid token or user inactive" });
      }
      req.user = user;
      req.userType = "admin";
    } else if (decoded.type === "user") {
      const user = await DocGia.findById(decoded.id);
      if (!user || !user.isActive) {
        return res
          .status(401)
          .json({ error: "Invalid token or user inactive" });
      }
      req.user = user;
      req.userType = "user";
    } else {
      return res.status(401).json({ error: "Invalid token type" });
    }

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expired" });
    }
    return res.status(403).json({ error: "Invalid token" });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.userType !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

const requireUser = (req, res, next) => {
  if (req.userType !== "user") {
    return res.status(403).json({ error: "User access required" });
  }
  next();
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireUser,
};
