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

export class ReceptionistModel {
  static async findAll() {
    const [rows] = await pool.execute(`
      SELECT
        r.receptionist_id,
        r.user_id,
        r.first_name,
        r.last_name,
        r.phone_number,
        r.created_at,
        r.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM receptionist AS r
      INNER JOIN users AS u ON r.user_id = u.user_id
      ORDER BY r.receptionist_id ASC
    `);
    return rows;
  }

  static async findById(receptionist_id) {
    const id = normalizePositiveInt(receptionist_id, "receptionist_id");
    const [rows] = await pool.execute(
      `
      SELECT
        r.receptionist_id,
        r.user_id,
        r.first_name,
        r.last_name,
        r.phone_number,
        r.created_at,
        r.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM receptionist AS r
      INNER JOIN users AS u ON r.user_id = u.user_id
      WHERE r.receptionist_id = ?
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
        r.receptionist_id,
        r.user_id,
        r.first_name,
        r.last_name,
        r.phone_number,
        r.created_at,
        r.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM receptionist AS r
      INNER JOIN users AS u ON r.user_id = u.user_id
      WHERE r.user_id = ?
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
      "SELECT * FROM receptionist WHERE first_name = ?",
      [first_name.trim()],
    );
    return rows;
  }

  static async findByLastName(last_name) {
    if (typeof last_name !== "string" || !last_name.trim()) {
      return [];
    }
    const [rows] = await pool.execute(
      "SELECT * FROM receptionist WHERE last_name = ?",
      [last_name.trim()],
    );
    return rows;
  }

  static async findByPhoneNumber(phone_number) {
    if (typeof phone_number !== "string" || !phone_number.trim()) {
      return null;
    }
    const [rows] = await pool.execute(
      "SELECT * FROM receptionist WHERE phone_number = ? LIMIT 1",
      [phone_number.trim()],
    );
    return rows[0] || null;
  }

  static async updateFirstName(receptionist_id, first_name) {
    const id = normalizePositiveInt(receptionist_id, "receptionist_id");
    const normalizedFirstName = normalizeRequiredString(
      first_name,
      "first_name",
      100,
    );

    const [results] = await pool.execute(
      "UPDATE receptionist SET first_name = ? WHERE receptionist_id = ?",
      [normalizedFirstName, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateLastName(receptionist_id, last_name) {
    const id = normalizePositiveInt(receptionist_id, "receptionist_id");
    const normalizedLastName = normalizeRequiredString(
      last_name,
      "last_name",
      100,
    );

    const [results] = await pool.execute(
      "UPDATE receptionist SET last_name = ? WHERE receptionist_id = ?",
      [normalizedLastName, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updatePhoneNumber(receptionist_id, phone_number) {
    const id = normalizePositiveInt(receptionist_id, "receptionist_id");
    const normalizedPhone = normalizeRequiredString(
      phone_number,
      "phone_number",
      30,
    );

    const [results] = await pool.execute(
      "UPDATE receptionist SET phone_number = ? WHERE receptionist_id = ?",
      [normalizedPhone, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateFields(receptionist_id, fields = {}) {
    const id = normalizePositiveInt(receptionist_id, "receptionist_id");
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

    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const [results] = await pool.execute(
      `UPDATE receptionist SET ${updates.join(", ")} WHERE receptionist_id = ?`,
      values,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
