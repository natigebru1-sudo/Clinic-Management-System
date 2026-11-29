import { pool } from "../config/db.js";

function normalizePositiveInt(value, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Valid ${label} is required`);
  }
  return num;
}

function normalizeRequiredString(value, label, maxLength = null) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Valid ${label} is required`);
  }
  const trimmed = value.trim();
  if (maxLength && trimmed.length > maxLength) {
    throw new Error(`${label} must be at most ${maxLength} characters`);
  }
  return trimmed;
}

export class PharmacistModel {
  static async findAll() {
    const [rows] = await pool.execute(`
      SELECT
        p.pharmacist_id,
        p.user_id,
        p.first_name,
        p.last_name,
        p.phone_number,
        p.licence_number,
        p.created_at,
        p.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM pharmacist AS p
      INNER JOIN users AS u ON p.user_id = u.user_id
      ORDER BY p.pharmacist_id ASC
    `);
    return rows;
  }

  static async findById(pharmacist_id) {
    const id = normalizePositiveInt(pharmacist_id, "pharmacist_id");
    const [rows] = await pool.execute(
      `
      SELECT
        p.pharmacist_id,
        p.user_id,
        p.first_name,
        p.last_name,
        p.phone_number,
        p.licence_number,
        p.created_at,
        p.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM pharmacist AS p
      INNER JOIN users AS u ON p.user_id = u.user_id
      WHERE p.pharmacist_id = ?
      LIMIT 1
      `,
      [id],
    );
    return rows[0] || null;
  }

  static async findByUserId(user_id) {
    const userId = normalizePositiveInt(user_id, "user_id");
    const [rows] = await pool.execute(
      `
      SELECT
        p.pharmacist_id,
        p.user_id,
        p.first_name,
        p.last_name,
        p.phone_number,
        p.licence_number,
        p.created_at,
        p.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM pharmacist AS p
      INNER JOIN users AS u ON p.user_id = u.user_id
      WHERE p.user_id = ?
      LIMIT 1
      `,
      [userId],
    );
    return rows[0] || null;
  }

  static async updateFields(pharmacist_id, fields = {}) {
    const id = normalizePositiveInt(pharmacist_id, "pharmacist_id");
    const updates = [];
    const values = [];

    if (fields.first_name !== undefined) {
      updates.push("first_name = ?");
      values.push(
        normalizeRequiredString(fields.first_name, "first_name", 100),
      );
    }

    if (fields.last_name !== undefined) {
      updates.push("last_name = ?");
      values.push(normalizeRequiredString(fields.last_name, "last_name", 100));
    }

    if (fields.phone_number !== undefined) {
      updates.push("phone_number = ?");
      values.push(
        normalizeRequiredString(fields.phone_number, "phone_number", 30),
      );
    }

    if (fields.licence_number !== undefined) {
      updates.push("licence_number = ?");
      values.push(
        normalizeRequiredString(fields.licence_number, "licence_number", 100),
      );
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const [results] = await pool.execute(
      `UPDATE pharmacist SET ${updates.join(", ")} WHERE pharmacist_id = ?`,
      values,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
