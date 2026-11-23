import { pool } from "../config/db.js";

export class DoctorModel {
  static async createDoctor(
    user_id,
    first_name,
    last_name,
    phone_number,
    specialization,
  ) {
    if (!phone_number || typeof phone_number !== "string") {
      throw new Error("Valid phone number is required");
    }

    if (
      typeof first_name !== "string" ||
      !first_name.trim() ||
      typeof last_name !== "string" ||
      !last_name.trim() ||
      typeof specialization !== "string" ||
      !specialization.trim()
    ) {
      throw new Error("First name, last name, and specialization are required");
    }

    const normalizedUserId = Number(user_id);
    const normalizedFirstName = first_name.trim();
    const normalizedLastName = last_name.trim();
    const normalizedPhone =
      typeof phone_number === "string" && phone_number.trim()
        ? phone_number.trim()
        : null;
    const normalizedSpecialization = specialization.trim();

    const [results] = await pool.execute(
      `INSERT INTO doctor (user_id, first_name, last_name, phone_number, specialization)
       VALUES (?, ?, ?, ?, ?)`,
      [
        normalizedUserId,
        normalizedFirstName,
        normalizedLastName,
        normalizedPhone,
        normalizedSpecialization,
      ],
    );

    return this.findById(results.insertId);
  }

  static async findById(doctor_id) {
    const [rows] = await pool.execute(
      "SELECT * FROM doctor WHERE doctor_id = ? LIMIT 1",
      [doctor_id],
    );
    return rows[0] || null;
  }

  static async findByUserId(user_id) {
    const [rows] = await pool.execute(
      `
      SELECT
        doctor.doctor_id,
        doctor.user_id,
        doctor.first_name,
        doctor.last_name,
        doctor.phone_number,
        doctor.specialization,
        users.email,
        users.role,
        users.department,
        users.is_active
      FROM doctor
      INNER JOIN users ON doctor.user_id = users.user_id
      WHERE doctor.user_id = ?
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
    if (typeof first_name !== "string" || !first_name.trim()) {
      throw new Error("First name is required");
    }

    const [results] = await pool.execute(
      "UPDATE doctor SET first_name = ? WHERE doctor_id = ?",
      [first_name.trim(), doctor_id],
    );

    if (results.affectedRows === 0) return null;
    return this.findById(doctor_id);
  }

  static async updateLastName(doctor_id, last_name) {
    if (typeof last_name !== "string" || !last_name.trim()) {
      throw new Error("Last name is required");
    }

    const [results] = await pool.execute(
      "UPDATE doctor SET last_name = ? WHERE doctor_id = ?",
      [last_name.trim(), doctor_id],
    );

    if (results.affectedRows === 0) return null;
    return this.findById(doctor_id);
  }

  static async updatePhoneNumber(doctor_id, phone_number) {
    const normalizedPhone =
      typeof phone_number === "string" && phone_number.trim()
        ? phone_number.trim()
        : null;

    const [results] = await pool.execute(
      "UPDATE doctor SET phone_number = ? WHERE doctor_id = ?",
      [normalizedPhone, doctor_id],
    );

    if (results.affectedRows === 0) return null;
    return this.findById(doctor_id);
  }

  static async updateSpecialization(doctor_id, specialization) {
    if (typeof specialization !== "string" || !specialization.trim()) {
      throw new Error("Specialization is required");
    }

    const [results] = await pool.execute(
      "UPDATE doctor SET specialization = ? WHERE doctor_id = ?",
      [specialization.trim(), doctor_id],
    );

    if (results.affectedRows === 0) return null;
    return this.findById(doctor_id);
  }
}
