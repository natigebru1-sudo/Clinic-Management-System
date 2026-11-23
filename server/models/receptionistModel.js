import { pool } from "../config/db.js";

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

export class ReceptionistModel {
  static async createReceptionist(
    user_id,
    first_name,
    last_name,
    phone_number,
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

    const [results] = await pool.execute(
      `INSERT INTO receptionist (
        user_id,
        first_name,
        last_name,
        phone_number
      ) VALUES (?, ?, ?, ?)`,
      [
        normalizedUserId,
        normalizedFirstName,
        normalizedLastName,
        normalizedPhone,
      ],
    );

    return this.findById(results.insertId);
  }

  static async findById(receptionist_id) {
    const id = normalizePositiveInt(receptionist_id, "receptionist_id");
    const [rows] = await pool.execute(
      "SELECT * FROM receptionist WHERE receptionist_id = ? LIMIT 1",
      [id],
    );
    return rows[0] || null;
  }

  static async findByUserId(user_id) {
    const userId = normalizePositiveInt(user_id, "user_id");
    const [rows] = await pool.execute(
      `
      SELECT
        receptionist.receptionist_id,
        receptionist.user_id,
        receptionist.first_name,
        receptionist.last_name,
        receptionist.phone_number,
        receptionist.created_at,
        receptionist.updated_at,
        users.email,
        users.role,
        users.department,
        users.is_active
      FROM receptionist
      INNER JOIN users ON receptionist.user_id = users.user_id
      WHERE receptionist.user_id = ?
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
    const normalizedLastName = normalizeRequiredString(last_name, "last_name");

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
    );

    const [results] = await pool.execute(
      "UPDATE receptionist SET phone_number = ? WHERE receptionist_id = ?",
      [normalizedPhone, id],
    );
    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
