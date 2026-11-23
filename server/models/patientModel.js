import { pool } from "../config/db.js";

function normalizeDateOfBirth(value) {
  let dateStr;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    dateStr = value.toISOString().slice(0, 10);
  } else if (typeof value === "string") {
    dateStr = value.trim();
  } else {
    throw new Error("Valid date of birth is required");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error("Date of birth must be in YYYY-MM-DD format");
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  // Reject impossible calendar dates like 2025-02-29 or 2025-13-01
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
  static async createPatient(
    user_id,
    first_name,
    last_name,
    date_of_birth,
    phone_number,
    demographic_region,
  ) {
    if (!Number.isInteger(Number(user_id)) || Number(user_id) <= 0) {
      throw new Error("Valid user_id is required");
    }

    if (
      typeof first_name !== "string" ||
      !first_name.trim() ||
      typeof last_name !== "string" ||
      !last_name.trim() ||
      typeof demographic_region !== "string" ||
      !demographic_region.trim()
    ) {
      throw new Error(
        "First name, last name, and demographic region are required",
      );
    }

    if (typeof phone_number !== "string" || !phone_number.trim()) {
      throw new Error("Valid phone number is required");
    }

    const normalizedDob = normalizeDateOfBirth(date_of_birth);

    const [results] = await pool.execute(
      `INSERT INTO patient (
        user_id,
        first_name,
        last_name,
        date_of_birth,
        phone_number,
        demographic_region
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Number(user_id),
        first_name.trim(),
        last_name.trim(),
        normalizedDob,
        phone_number.trim(),
        demographic_region.trim(),
      ],
    );

    return this.findById(results.insertId);
  }

  static async findById(patient_id) {
    const [rows] = await pool.execute(
      "SELECT * FROM patient WHERE patient_id = ? LIMIT 1",
      [patient_id],
    );
    return rows[0] || null;
  }

  static async findByUserId(user_id) {
    const [rows] = await pool.execute(
      `
        SELECT
            patient.patient_id,
            patient.user_id,
            patient.first_name,
            patient.last_name,
            patient.date_of_birth,
            patient.phone_number,
            patient.demographic_region,
            user.email,
            user.role
        FROM patient
        INNER JOIN users AS user ON patient.user_id = user.user_id
        WHERE patient.user_id = ?
        LIMIT 1
        `,
      [user_id],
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

  static async updateFirstName(patient_id, first_name) {
    if (typeof first_name !== "string" || !first_name.trim()) {
      throw new Error("Valid first name is required");
    }

    const [results] = await pool.execute(
      "UPDATE patient SET first_name = ? WHERE patient_id = ?",
      [first_name.trim(), patient_id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(patient_id);
  }

  static async updateLastName(patient_id, last_name) {
    if (typeof last_name !== "string" || !last_name.trim()) {
      throw new Error("Valid last name is required");
    }

    const [results] = await pool.execute(
      "UPDATE patient SET last_name = ? WHERE patient_id = ?",
      [last_name.trim(), patient_id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(patient_id);
  }

  static async updatePhoneNumber(patient_id, phone_number) {
    const normalizedPhone =
      typeof phone_number === "string" && phone_number.trim()
        ? phone_number.trim()
        : null;

    const [results] = await pool.execute(
      "UPDATE patient SET phone_number = ? WHERE patient_id = ?",
      [normalizedPhone, patient_id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(patient_id);
  }

  static async updateDemographicRegion(patient_id, demographic_region) {
    if (typeof demographic_region !== "string" || !demographic_region.trim()) {
      throw new Error("Valid demographic region is required");
    }

    const [results] = await pool.execute(
      "UPDATE patient SET demographic_region = ? WHERE patient_id = ?",
      [demographic_region.trim(), patient_id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(patient_id);
  }

  static async updateDateOfBirth(patient_id, date_of_birth) {
    const normalizedDob = normalizeDateOfBirth(date_of_birth);

    const [results] = await pool.execute(
      "UPDATE patient SET date_of_birth = ? WHERE patient_id = ?",
      [normalizedDob, patient_id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(patient_id);
  }
}
