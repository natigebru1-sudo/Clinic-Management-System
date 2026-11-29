import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserModel } from "../models/userModel.js";
import { sanitizeUser } from "../utils/sanitize.js";
import { parsePositiveInt } from "../utils/parseID.js";

export class AuthController {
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

      if (!process.env.JWT_SECRET) {
        console.error("Missing JWT_SECRET environment variable");
        return res.status(500).json({ message: "Server configuration error" });
      }

      const isMatch = await bcrypt.compare(password, user.hashed_password);
      if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = jwt.sign(
        { user_id: user.user_id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN },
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
