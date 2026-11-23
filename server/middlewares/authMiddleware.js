import jwt from "jsonwebtoken";
import { UserModel } from "../models/userModel.js";

export const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication token required" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: "Authentication token required" });
    }

    if (!process.env.JWT_SECRET) {
      console.error("Missing JWT_SECRET environment variable");
      return res.status(500).json({ message: "Server configuration error" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch current user state so deactivated or deleted accounts are blocked immediately
    const user = await UserModel.findById(decoded.user_id);
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    if (!user.is_active) {
      return res.status(403).json({ message: "Account is inactive" });
    }

    req.user = {
      user_id: user.user_id,
      email: user.email,
      role: user.role,
      department: user.department,
      is_active: user.is_active,
    };

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token has expired" });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token" });
    }
    console.error("Authentication middleware error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
