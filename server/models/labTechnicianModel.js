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

function normalizeAvailabilityStatus(status) {
  if (status === "available" || status === "unavailable") {
    return status;
  }
  throw new Error("Invalid availability_status");
}

export class LabTechnicianModel {
  static async findAll() {
    const [rows] = await pool.execute(`
      SELECT
        lt.lab_technician_id,
        lt.user_id,
        lt.first_name,
        lt.last_name,
        lt.phone_number,
        lt.specialization,
        lt.availability_status,
        lt.created_at,
        lt.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM lab_technician AS lt
      INNER JOIN users AS u ON lt.user_id = u.user_id
      ORDER BY lt.lab_technician_id ASC
    `);
    return rows;
  }

  static async findById(lab_technician_id) {
    const id = normalizePositiveInt(lab_technician_id, "lab_technician_id");
    const [rows] = await pool.execute(
      `
      SELECT
        lt.lab_technician_id,
        lt.user_id,
        lt.first_name,
        lt.last_name,
        lt.phone_number,
        lt.specialization,
        lt.availability_status,
        lt.created_at,
        lt.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM lab_technician AS lt
      INNER JOIN users AS u ON lt.user_id = u.user_id
      WHERE lt.lab_technician_id = ?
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
        lt.lab_technician_id,
        lt.user_id,
        lt.first_name,
        lt.last_name,
        lt.phone_number,
        lt.specialization,
        lt.availability_status,
        lt.created_at,
        lt.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM lab_technician AS lt
      INNER JOIN users AS u ON lt.user_id = u.user_id
      WHERE lt.user_id = ?
      LIMIT 1
      `,
      [userId],
    );
    return rows[0] || null;
  }

  static async updateFields(lab_technician_id, fields = {}) {
    const id = normalizePositiveInt(lab_technician_id, "lab_technician_id");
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

    if (fields.specialization !== undefined) {
      updates.push("specialization = ?");
      values.push(
        normalizeRequiredString(fields.specialization, "specialization", 150),
      );
    }

    if (fields.availability_status !== undefined) {
      updates.push("availability_status = ?");
      values.push(normalizeAvailabilityStatus(fields.availability_status));
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const [results] = await pool.execute(
      `UPDATE lab_technician SET ${updates.join(", ")} WHERE lab_technician_id = ?`,
      values,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
