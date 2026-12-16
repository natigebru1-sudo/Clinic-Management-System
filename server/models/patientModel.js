import { pool } from "../config/db.js";
import { parsePositiveInt } from "../utils/parseID.js";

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

function normalizeDateOfBirth(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  let dateStr;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    dateStr = value.toISOString().slice(0, 10);
  } else if (typeof value === "string") {
    dateStr = value.trim();
  } else {
    throw new Error("Date of birth must be in YYYY-MM-DD format");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error("Date of birth must be in YYYY-MM-DD format");
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error("Invalid calendar date for date of birth");
  }

  const todayUtc = new Date().toISOString().slice(0, 10);
  if (dateStr > todayUtc) {
    throw new Error("Date of birth cannot be in the future");
  }

  if (year < 1900) {
    throw new Error("Date of birth is out of valid range");
  }

  return dateStr;
}

export class PatientModel {
  static async findByDoctorId(doctor_id) {
    const id = parsePositiveInt(doctor_id, "doctor_id");
    const [rows] = await pool.execute(
      `SELECT DISTINCT
         p.patient_id, p.user_id, p.first_name, p.last_name,
         p.date_of_birth, p.phone_number, p.demographic_region,
         p.created_at, p.updated_at, u.email, u.role, u.is_active
       FROM patient AS p
       INNER JOIN users AS u ON p.user_id = u.user_id
       LEFT JOIN appointment AS a ON a.patient_id = p.patient_id
       LEFT JOIN medical_record AS mr ON mr.patient_id = p.patient_id
       WHERE a.doctor_id = ? OR mr.doctor_id = ?
       ORDER BY p.patient_id ASC`,
      [id, id],
    );
    return rows;
  }

  static async findAll() {
    const [rows] = await pool.execute(`
      SELECT
        p.patient_id,
        p.user_id,
        p.first_name,
        p.last_name,
        p.date_of_birth,
        p.phone_number,
        p.demographic_region,
        p.created_at,
        p.updated_at,
        u.email,
        u.role,
        u.is_active
      FROM patient AS p
      INNER JOIN users AS u ON p.user_id = u.user_id
      ORDER BY p.patient_id ASC
    `);
    return rows;
  }

  static async findById(patient_id) {
    const id = parsePositiveInt(patient_id, "patient_id");
    const [rows] = await pool.execute(
      `
      SELECT
        p.patient_id,
        p.user_id,
        p.first_name,
        p.last_name,
        p.date_of_birth,
        p.phone_number,
        p.demographic_region,
        p.created_at,
        p.updated_at,
        u.email,
        u.role,
        u.is_active
      FROM patient AS p
      INNER JOIN users AS u ON p.user_id = u.user_id
      WHERE p.patient_id = ?
      LIMIT 1
      `,
      [id],
    );
    return rows[0] || null;
  }

  static async findByUserId(user_id) {
    const userId = parsePositiveInt(user_id, "user_id");
    const [rows] = await pool.execute(
      `
      SELECT
        p.patient_id,
        p.user_id,
        p.first_name,
        p.last_name,
        p.date_of_birth,
        p.phone_number,
        p.demographic_region,
        p.created_at,
        p.updated_at,
        u.email,
        u.role,
        u.is_active
      FROM patient AS p
      INNER JOIN users AS u ON p.user_id = u.user_id
      WHERE p.user_id = ?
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
      "SELECT * FROM patient WHERE first_name = ?",
      [first_name.trim()],
    );
    return rows;
  }

  static async findByLastName(last_name) {
    if (typeof last_name !== "string" || !last_name.trim()) {
      return [];
    }
    const [rows] = await pool.execute(
      "SELECT * FROM patient WHERE last_name = ?",
      [last_name.trim()],
    );
    return rows;
  }

  static async findByPhoneNumber(phone_number) {
    if (typeof phone_number !== "string" || !phone_number.trim()) {
      return null;
    }
    const [rows] = await pool.execute(
      "SELECT * FROM patient WHERE phone_number = ? LIMIT 1",
      [phone_number.trim()],
    );
    return rows[0] || null;
  }

  static async findByDemographicRegion(demographic_region) {
    if (typeof demographic_region !== "string" || !demographic_region.trim()) {
      return [];
    }
    const [rows] = await pool.execute(
      "SELECT * FROM patient WHERE demographic_region = ?",
      [demographic_region.trim()],
    );
    return rows;
  }

  static async updatePatientFields(patient_id, fields = {}) {
    const id = parsePositiveInt(patient_id, "patient_id");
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
      const normalizedPhone =
        typeof fields.phone_number === "string" && fields.phone_number.trim()
          ? fields.phone_number.trim()
          : null;
      updates.push("phone_number = ?");
      values.push(normalizedPhone);
    }

    if (fields.date_of_birth !== undefined) {
      const normalizedDob = normalizeDateOfBirth(fields.date_of_birth);
      updates.push("date_of_birth = ?");
      values.push(normalizedDob);
    }

    if (fields.demographic_region !== undefined) {
      updates.push("demographic_region = ?");
      values.push(
        normalizeRequiredString(
          fields.demographic_region,
          "demographic_region",
          100,
        ),
      );
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const [results] = await pool.execute(
      `UPDATE patient SET ${updates.join(", ")} WHERE patient_id = ?`,
      values,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
