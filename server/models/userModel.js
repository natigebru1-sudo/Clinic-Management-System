import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

export class UserModel {
  static async createUser({
    email,
    hashed_password,
    role = "patient",
    department = null,
    is_active = true,
  }) {
    const normalizedEmail = email.trim().toLowerCase();
    const hashPassword = await bcrypt.hash(hashed_password, 10);

    const [results] = await pool.execute(
      "INSERT INTO users (email, hashed_password, role, department, is_active) VALUES (?, ?, ?, ?, ?)",
      [normalizedEmail, hashPassword, role, department, is_active],
    );

    return this.findById(results.insertId);
  }

  static async findById(user_id) {
    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE user_id = ? LIMIT 1",
      [user_id],
    );
    return rows[0] || null;
  }

  static async findByEmail(email) {
    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE email = ? LIMIT 1",
      [email.trim().toLowerCase()],
    );
    return rows[0] || null;
  }

  static async findByDepartment(department) {
    if (!department || !department.trim()) {
      return [];
    }

    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE department = ?",
      [department.trim()],
    );
    return rows;
  }

  static async updateEmail(user_id, email) {
    if (!email || typeof email !== "string" || !email.trim()) {
      throw new Error("A valid email is required");
    }
    const normalizedEmail = email.trim().toLowerCase();
    await pool.execute("UPDATE users SET email = ? WHERE user_id = ?", [
      normalizedEmail,
      user_id,
    ]);
    return this.findById(user_id);
  }

  static async updatePassword(user_id, hashed_password) {
    if (
      !hashed_password ||
      typeof hashed_password !== "string" ||
      hashed_password.length < 8
    ) {
      throw new Error("Password must be at least 8 characters long");
    }

    const hashPassword = await bcrypt.hash(hashed_password, 10);
    const [result] = await pool.execute(
      "UPDATE users SET hashed_password = ? WHERE user_id = ?",
      [hashPassword, user_id],
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(user_id);
  }

  static async updateDepartment(user_id, department) {
    const normalizedDepartment =
      typeof department === "string" ? department.trim() || null : null;

    const [result] = await pool.execute(
      "UPDATE users SET department = ? WHERE user_id = ?",
      [normalizedDepartment, user_id],
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(user_id);
  }

  static async updateIsActive(user_id, is_active) {
    if (typeof is_active !== "boolean") {
      throw new Error("is_active must be a boolean");
    }

    const [result] = await pool.execute(
      "UPDATE users SET is_active = ? WHERE user_id = ?",
      [is_active, user_id],
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(user_id);
  }
}
