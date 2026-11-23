import { pool } from "../config/db.js";

const VALID_AVAILABILITY_STATUSES = ["available", "unavailable"];

function normalizePositiveInt(value, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Valid ${label} is required`);
  }
  return num;
}

function normalizeRequiredString(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Valid ${label} is required`);
  }
  return value.trim();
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
  static async createNurse(
    user_id,
    first_name,
    last_name,
    phone_number,
    availability_status = "available",
  ) {
    const normalizedUserId = normalizePositiveInt(user_id, "user_id");
    const normalizedFirstName = normalizeRequiredString(
      first_name,
      "first_name",
    );
    const normalizedLastName = normalizeRequiredString(last_name, "last_name");
    const normalizedPhone = normalizeRequiredString(
      phone_number,
      "phone_number",
    );
    const normalizedAvailability =
      normalizeAvailabilityStatus(availability_status);

    const [results] = await pool.execute(
      `INSERT INTO nurse (
        user_id,
        first_name,
        last_name,
        phone_number,
        availability_status
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        normalizedUserId,
        normalizedFirstName,
        normalizedLastName,
        normalizedPhone,
        normalizedAvailability,
      ],
    );

    return this.findById(results.insertId);
  }

  static async findById(nurse_id) {
    const id = normalizePositiveInt(nurse_id, "nurse_id");
    const [rows] = await pool.execute(
      "SELECT * FROM nurse WHERE nurse_id = ? LIMIT 1",
      [id],
    );
    return rows[0] || null;
  }

  static async findByUserId(user_id) {
    const userId = normalizePositiveInt(user_id, "user_id");
    const [rows] = await pool.execute(
      `
      SELECT
        nurse.nurse_id,
        nurse.user_id,
        nurse.first_name,
        nurse.last_name,
        nurse.phone_number,
        nurse.availability_status,
        nurse.created_at,
        nurse.updated_at,
        users.email,
        users.role,
        users.department,
        users.is_active
      FROM nurse
      INNER JOIN users ON nurse.user_id = users.user_id
      WHERE nurse.user_id = ?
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
    const normalizedLastName = normalizeRequiredString(last_name, "last_name");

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
}
