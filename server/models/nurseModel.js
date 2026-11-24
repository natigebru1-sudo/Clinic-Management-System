import { pool } from "../config/db.js";

const VALID_AVAILABILITY_STATUSES = ["available", "unavailable"];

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
  if (
    typeof status !== "string" ||
    !VALID_AVAILABILITY_STATUSES.includes(status.trim())
  ) {
    throw new Error(
      `Invalid availability_status. Expected one of: ${VALID_AVAILABILITY_STATUSES.join(", ")}`,
    );
  }
  return status.trim();
}

export class NurseModel {
  static async findAll() {
    const [rows] = await pool.execute(`
      SELECT
        n.nurse_id,
        n.user_id,
        n.first_name,
        n.last_name,
        n.phone_number,
        n.availability_status,
        n.created_at,
        n.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM nurse AS n
      INNER JOIN users AS u ON n.user_id = u.user_id
      ORDER BY n.nurse_id ASC
    `);
    return rows;
  }

  static async findById(nurse_id) {
    const id = normalizePositiveInt(nurse_id, "nurse_id");
    const [rows] = await pool.execute(
      `
      SELECT
        n.nurse_id,
        n.user_id,
        n.first_name,
        n.last_name,
        n.phone_number,
        n.availability_status,
        n.created_at,
        n.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM nurse AS n
      INNER JOIN users AS u ON n.user_id = u.user_id
      WHERE n.nurse_id = ?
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
        n.nurse_id,
        n.user_id,
        n.first_name,
        n.last_name,
        n.phone_number,
        n.availability_status,
        n.created_at,
        n.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM nurse AS n
      INNER JOIN users AS u ON n.user_id = u.user_id
      WHERE n.user_id = ?
      LIMIT 1
      `,
      [userId],
    );
    return rows[0] || null;
  }

  static async findByFirstName(first_name) {
    if (typeof first_name !== "string" || !first_name.trim()) {
      return [];
    }
    const [rows] = await pool.execute(
      "SELECT * FROM nurse WHERE first_name = ?",
      [first_name.trim()],
    );
    return rows;
  }

  static async findByLastName(last_name) {
    if (typeof last_name !== "string" || !last_name.trim()) {
      return [];
    }
    const [rows] = await pool.execute(
      "SELECT * FROM nurse WHERE last_name = ?",
      [last_name.trim()],
    );
    return rows;
  }

  static async findByPhoneNumber(phone_number) {
    if (typeof phone_number !== "string" || !phone_number.trim()) {
      return null;
    }
    const [rows] = await pool.execute(
      "SELECT * FROM nurse WHERE phone_number = ? LIMIT 1",
      [phone_number.trim()],
    );
    return rows[0] || null;
  }

  static async findByAvailabilityStatus(availability_status) {
    const normalizedAvailability =
      normalizeAvailabilityStatus(availability_status);
    const [rows] = await pool.execute(
      "SELECT * FROM nurse WHERE availability_status = ?",
      [normalizedAvailability],
    );
    return rows;
  }

  static async updateFirstName(nurse_id, first_name) {
    const id = normalizePositiveInt(nurse_id, "nurse_id");
    const normalizedFirstName = normalizeRequiredString(
      first_name,
      "first_name",
      100,
    );

    const [results] = await pool.execute(
      "UPDATE nurse SET first_name = ? WHERE nurse_id = ?",
      [normalizedFirstName, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateLastName(nurse_id, last_name) {
    const id = normalizePositiveInt(nurse_id, "nurse_id");
    const normalizedLastName = normalizeRequiredString(
      last_name,
      "last_name",
      100,
    );

    const [results] = await pool.execute(
      "UPDATE nurse SET last_name = ? WHERE nurse_id = ?",
      [normalizedLastName, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updatePhoneNumber(nurse_id, phone_number) {
    const id = normalizePositiveInt(nurse_id, "nurse_id");
    const normalizedPhone = normalizeRequiredString(
      phone_number,
      "phone_number",
      30,
    );

    const [results] = await pool.execute(
      "UPDATE nurse SET phone_number = ? WHERE nurse_id = ?",
      [normalizedPhone, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateAvailabilityStatus(nurse_id, availability_status) {
    const id = normalizePositiveInt(nurse_id, "nurse_id");
    const normalizedAvailability =
      normalizeAvailabilityStatus(availability_status);

    const [results] = await pool.execute(
      "UPDATE nurse SET availability_status = ? WHERE nurse_id = ?",
      [normalizedAvailability, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateFields(nurse_id, fields = {}) {
    const id = normalizePositiveInt(nurse_id, "nurse_id");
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

    if (fields.availability_status !== undefined) {
      updates.push("availability_status = ?");
      values.push(normalizeAvailabilityStatus(fields.availability_status));
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const [results] = await pool.execute(
      `UPDATE nurse SET ${updates.join(", ")} WHERE nurse_id = ?`,
      values,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
