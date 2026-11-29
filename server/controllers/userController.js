import { UserModel } from "../models/userModel.js";
import { validateCreateStaffInput } from "../validators/userSchema.js";

const sanitizeUser = (user) => {
  if (!user) return null;
  const { hashed_password, ...safeUser } = user;
  return safeUser;
};

const parseId = (rawId) => {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export class UserController {
  static async createPatient(req, res) {
    try {
      const body = req.validated?.body || req.body;
      const {
        email,
        password,
        hashed_password,
        department = null,
        is_active = true,
        first_name,
        last_name,
        date_of_birth = null,
        phone_number = null,
        demographic_region,
      } = body;

      const rawPassword = password ?? hashed_password;

      const created = await UserModel.createPatient({
        email,
        hashed_password: rawPassword,
        department,
        is_active,
        first_name,
        last_name,
        date_of_birth,
        phone_number,
        demographic_region,
      });

      return res.status(201).json({
        message: "Patient created successfully",
        user: sanitizeUser(created),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Email or patient record already exists" });
      }
      if (
        error.message?.includes("Valid") ||
        error.message?.includes("required") ||
        error.message?.includes("password")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating patient:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async createStaff(req, res) {
    try {
      if (req.user?.role !== "admin") {
        return res.status(403).json({
          message: "Only admin is authorized to create staff accounts",
        });
      }

      const body = req.validated?.body || req.body;
      const validationErrors = validateCreateStaffInput(body);
      if (validationErrors.length > 0) {
        return res.status(400).json({
          message: validationErrors[0],
          errors: validationErrors,
        });
      }

      const {
        email,
        password,
        role,
        department = null,
        is_active = true,
        first_name,
        last_name,
        phone_number,
        specialization,
        availability_status = "available",
        licence_number,
      } = body;

      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({ message: "User already exists" });
      }

      const createdStaff = await UserModel.createStaff({
        email,
        hashed_password: password,
        role,
        department,
        is_active,
        first_name,
        last_name,
        phone_number,
        specialization,
        availability_status,
        licence_number,
      });

      return res.status(201).json({
        message: "Staff account created successfully",
        user: createdStaff,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "User already exists" });
      }
      if (
        error.message === "Invalid staff role" ||
        error.message?.includes("is required")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating staff:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getById(req, res) {
    try {
      const targetUserId = parseId(req.params.id);
      if (!targetUserId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const isAdmin = req.user?.role === "admin";
      const isSelf = req.user?.user_id === targetUserId;
      if (!isAdmin && !isSelf) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const user = await UserModel.findById(targetUserId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json({ user: sanitizeUser(user) });
    } catch (error) {
      console.error("Error fetching user by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getByDepartment(req, res) {
    try {
      if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const query = req.validated?.query || req.query;
      const params = req.validated?.params || req.params;
      const department = query?.department || params?.department;
      if (!department || typeof department !== "string" || !department.trim()) {
        return res.status(400).json({ message: "Department is required" });
      }

      const users = await UserModel.findByDepartment(department);
      return res.status(200).json({ users: users.map(sanitizeUser) });
    } catch (error) {
      console.error("Error fetching users by department:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateEmail(req, res) {
    try {
      const targetUserId = parseId(req.params.id);
      if (!targetUserId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const isAdmin = req.user?.role === "admin";
      const isSelf = req.user?.user_id === targetUserId;
      if (!isAdmin && !isSelf) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const body = req.validated?.body || req.body;
      const { email } = body;
      if (!email || typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ message: "A valid email is required" });
      }

      const existing = await UserModel.findById(targetUserId);
      if (!existing) {
        return res.status(404).json({ message: "User not found" });
      }

      const updated = await UserModel.updateEmail(targetUserId, email);
      return res.status(200).json({
        message: "Email updated successfully",
        user: sanitizeUser(updated),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Email is already in use" });
      }
      console.error("Error updating email:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updatePassword(req, res) {
    try {
      const targetUserId = parseId(req.params.id);
      if (!targetUserId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const isAdmin = req.user?.role === "admin";
      const isSelf = req.user?.user_id === targetUserId;
      if (!isAdmin && !isSelf) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const body = req.validated?.body || req.body;
      const { password } = body;
      if (!password || typeof password !== "string" || password.length < 8) {
        return res
          .status(400)
          .json({ message: "Password must be at least 8 characters long" });
      }

      const updated = await UserModel.updatePassword(targetUserId, password);
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Error updating password:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateDepartment(req, res) {
    try {
      if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const targetUserId = parseId(req.params.id);
      if (!targetUserId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const body = req.validated?.body || req.body;
      const { department } = body;
      const updated = await UserModel.updateDepartment(
        targetUserId,
        department,
      );
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json({
        message: "Department updated successfully",
        user: sanitizeUser(updated),
      });
    } catch (error) {
      console.error("Error updating department:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateIsActive(req, res) {
    try {
      if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const targetUserId = parseId(req.params.id);
      if (!targetUserId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const body = req.validated?.body || req.body;
      const { is_active } = body;
      if (typeof is_active !== "boolean") {
        return res.status(400).json({ message: "is_active must be a boolean" });
      }

      const updated = await UserModel.updateIsActive(targetUserId, is_active);
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json({
        message: "Account status updated successfully",
        user: sanitizeUser(updated),
      });
    } catch (error) {
      console.error("Error updating user active status:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
