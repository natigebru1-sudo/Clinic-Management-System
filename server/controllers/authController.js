import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserModel } from "../models/userModel.js";
import { sanitizeUser } from "../utils/sanitize.js";
import { parsePositiveInt } from "../utils/parseID.js";

const STAFF_ROLES = new Set(["admin", "doctor", "nurse", "receptionist"]);

export class AuthController {
  static async register(req, res) {
    try {
      const actorRole = req.user?.role;
      if (!["admin", "receptionist"].includes(actorRole)) {
        return res.status(403).json({
          message: "Only admin or receptionist can register accounts",
        });
      }

      const { email, password, department, role } = req.body;

      if (
        !email ||
        typeof email !== "string" ||
        !email.trim() ||
        !password ||
        typeof password !== "string"
      ) {
        return res
          .status(400)
          .json({ message: "Email and password are required" });
      }

      if (password.length < 8) {
        return res
          .status(400)
          .json({ message: "Password must be at least 8 characters" });
      }

      const targetRole = role ?? "patient";

      // Receptionists are restricted to registering patient accounts only
      if (actorRole === "receptionist" && targetRole !== "patient") {
        return res.status(403).json({
          message:
            "Receptionists are only authorized to register patient accounts",
        });
      }

      // Only admins can register staff accounts
      if (STAFF_ROLES.has(targetRole) && actorRole !== "admin") {
        return res.status(403).json({
          message: "Only admin can register staff accounts",
        });
      }

      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({ message: "User already exists" });
      }

      const createdUser = await UserModel.createUser({
        email,
        hashed_password: password,
        department:
          typeof department === "string" && department.trim()
            ? department.trim()
            : null,
        role: targetRole,
      });

      const safeUser = sanitizeUser(createdUser);

      const token = jwt.sign(
        {
          user_id: safeUser.user_id,
          email: safeUser.email,
          role: safeUser.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1h" },
      );

      return res.status(201).json({ token, user: safeUser });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "User already exists" });
      }
      console.error("Error during registration:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;

      if (
        !email ||
        typeof email !== "string" ||
        !password ||
        typeof password !== "string"
      ) {
        return res
          .status(400)
          .json({ message: "Email and password are required" });
      }

      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      if (!user.is_active) {
        return res.status(403).json({ message: "Account is inactive" });
      }

      const isMatch = await bcrypt.compare(password, user.hashed_password);
      if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = jwt.sign(
        { user_id: user.user_id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1h" },
      );

      return res.status(200).json({
        message: "Login successful",
        token,
        user: sanitizeUser(user),
      });
    } catch (error) {
      console.error("Error during login:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async logout(req, res) {
    return res.status(200).json({ message: "Logged out successfully" });
  }

  static async me(req, res) {
    try {
      let userId;
      try {
        userId = parsePositiveInt(req.user?.user_id, "user_id");
      } catch {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const user = await UserModel.findById(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (!user.is_active) {
        return res.status(403).json({ message: "Account is inactive" });
      }

      return res.status(200).json({ user: sanitizeUser(user) });
    } catch (error) {
      console.error("Error fetching current user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
