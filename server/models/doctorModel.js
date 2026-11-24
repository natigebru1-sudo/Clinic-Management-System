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

export class DoctorModel {
  static async findAll() {
    const [rows] = await pool.execute(`
      SELECT
        d.doctor_id,
        d.user_id,
        d.first_name,
        d.last_name,
        d.phone_number,
        d.specialization,
        d.created_at,
        d.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM doctor AS d
      INNER JOIN users AS u ON d.user_id = u.user_id
      ORDER BY d.doctor_id ASC
    `);
    return rows;
  }

  static async findById(doctor_id) {
    const id = normalizePositiveInt(doctor_id, "doctor_id");
    const [rows] = await pool.execute(
      `
      SELECT
        d.doctor_id,
        d.user_id,
        d.first_name,
        d.last_name,
        d.phone_number,
        d.specialization,
        d.created_at,
        d.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM doctor AS d
      INNER JOIN users AS u ON d.user_id = u.user_id
      WHERE d.doctor_id = ?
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
        d.doctor_id,
        d.user_id,
        d.first_name,
        d.last_name,
        d.phone_number,
        d.specialization,
        d.created_at,
        d.updated_at,
        u.email,
        u.role,
        u.department,
        u.is_active
      FROM doctor AS d
      INNER JOIN users AS u ON d.user_id = u.user_id
      WHERE d.user_id = ?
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
      "SELECT * FROM doctor WHERE first_name = ?",
      [first_name.trim()],
    );
    return rows;
  }

  static async findByLastName(last_name) {
    if (typeof last_name !== "string" || !last_name.trim()) {
      return [];
    }
    const [rows] = await pool.execute(
      "SELECT * FROM doctor WHERE last_name = ?",
      [last_name.trim()],
    );
    return rows;
  }

  static async findBySpecialization(specialization) {
    if (typeof specialization !== "string" || !specialization.trim()) {
      return [];
    }
    const [rows] = await pool.execute(
      "SELECT * FROM doctor WHERE specialization = ?",
      [specialization.trim()],
    );
    return rows;
  }

  static async findByPhoneNumber(phone_number) {
    if (typeof phone_number !== "string" || !phone_number.trim()) {
      return null;
    }
    const [rows] = await pool.execute(
      "SELECT * FROM doctor WHERE phone_number = ? LIMIT 1",
      [phone_number.trim()],
    );
    return rows[0] || null;
  }

  static async updateFirstName(doctor_id, first_name) {
    const id = normalizePositiveInt(doctor_id, "doctor_id");
    const normalizedFirstName = normalizeRequiredString(
      first_name,
      "first_name",
      100,
    );

    const [results] = await pool.execute(
      "UPDATE doctor SET first_name = ? WHERE doctor_id = ?",
      [normalizedFirstName, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateLastName(doctor_id, last_name) {
    const id = normalizePositiveInt(doctor_id, "doctor_id");
    const normalizedLastName = normalizeRequiredString(
      last_name,
      "last_name",
      100,
    );

    const [results] = await pool.execute(
      "UPDATE doctor SET last_name = ? WHERE doctor_id = ?",
      [normalizedLastName, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updatePhoneNumber(doctor_id, phone_number) {
    const id = normalizePositiveInt(doctor_id, "doctor_id");
    const normalizedPhone = normalizeRequiredString(
      phone_number,
      "phone_number",
      30,
    );

    const [results] = await pool.execute(
      "UPDATE doctor SET phone_number = ? WHERE doctor_id = ?",
      [normalizedPhone, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateSpecialization(doctor_id, specialization) {
    const id = normalizePositiveInt(doctor_id, "doctor_id");
    const normalizedSpecialization = normalizeRequiredString(
      specialization,
      "specialization",
      150,
    );

    const [results] = await pool.execute(
      "UPDATE doctor SET specialization = ? WHERE doctor_id = ?",
      [normalizedSpecialization, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateFields(doctor_id, fields = {}) {
    const id = normalizePositiveInt(doctor_id, "doctor_id");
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

    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const [results] = await pool.execute(
      `UPDATE doctor SET ${updates.join(", ")} WHERE doctor_id = ?`,
      values,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
