import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

function requireTrimmedString(value, fieldName) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${fieldName} is required`);
  }
  return value.trim();
}

export class UserModel {
  static async createUser({
    email,
    hashed_password,
    role = "patient",
    department = null,
    is_active = true,
  }) {
    const normalizedEmail = email.trim().toLowerCase();
    const hashPassword = await bcrypt.hash(hashed_password, 10);

    const [results] = await pool.execute(
      "INSERT INTO users (email, hashed_password, role, department, is_active) VALUES (?, ?, ?, ?, ?)",
      [normalizedEmail, hashPassword, role, department, is_active],
    );

    return this.findById(results.insertId);
  }

  static async createStaff({
    email,
    hashed_password,
    role,
    department = null,
    is_active = true,
    first_name,
    last_name,
    phone_number,
    specialization,
    availability_status = "available",
    licence_number,
  }) {
    const validStaffRoles = new Set([
      "admin",
      "doctor",
      "nurse",
      "receptionist",
      "lab_technician",
      "pharmacist",
    ]);
    if (!validStaffRoles.has(role)) {
      throw new Error("Invalid staff role");
    }

    const normalizedEmail = requireTrimmedString(email, "email").toLowerCase();
    const normalizedDept =
      typeof department === "string" && department.trim()
        ? department.trim()
        : null;

    let normalizedFirstName = null;
    let normalizedLastName = null;
    let normalizedPhone = null;
    let normalizedSpecialization = null;
    let normalizedLicenceNumber = null;

    if (role !== "admin") {
      normalizedFirstName = requireTrimmedString(first_name, "first_name");
      normalizedLastName = requireTrimmedString(last_name, "last_name");
      normalizedPhone = requireTrimmedString(phone_number, "phone_number");
    }

    if (role === "doctor" || role === "lab_technician") {
      normalizedSpecialization = requireTrimmedString(
        specialization,
        "specialization",
      );
    }

    if (role === "pharmacist") {
      normalizedLicenceNumber = requireTrimmedString(
        licence_number,
        "licence_number",
      );
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const hashPassword = await bcrypt.hash(hashed_password, 10);

      const [userResult] = await connection.execute(
        `INSERT INTO users (email, hashed_password, role, department, is_active)
         VALUES (?, ?, ?, ?, ?)`,
        [normalizedEmail, hashPassword, role, normalizedDept, is_active],
      );

      const userId = userResult.insertId;
      let profile = null;

      if (role === "doctor") {
        const [docResult] = await connection.execute(
          `INSERT INTO doctor (user_id, first_name, last_name, phone_number, specialization)
           VALUES (?, ?, ?, ?, ?)`,
          [
            userId,
            normalizedFirstName,
            normalizedLastName,
            normalizedPhone,
            normalizedSpecialization,
          ],
        );
        profile = {
          doctor_id: docResult.insertId,
          user_id: userId,
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          phone_number: normalizedPhone,
          specialization: normalizedSpecialization,
        };
      } else if (role === "nurse") {
        const nurseStatus =
          availability_status === "unavailable" ? "unavailable" : "available";
        const [nurseResult] = await connection.execute(
          `INSERT INTO nurse (user_id, first_name, last_name, phone_number, availability_status)
           VALUES (?, ?, ?, ?, ?)`,
          [
            userId,
            normalizedFirstName,
            normalizedLastName,
            normalizedPhone,
            nurseStatus,
          ],
        );
        profile = {
          nurse_id: nurseResult.insertId,
          user_id: userId,
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          phone_number: normalizedPhone,
          availability_status: nurseStatus,
        };
      } else if (role === "receptionist") {
        const [recResult] = await connection.execute(
          `INSERT INTO receptionist (user_id, first_name, last_name, phone_number)
           VALUES (?, ?, ?, ?)`,
          [userId, normalizedFirstName, normalizedLastName, normalizedPhone],
        );
        profile = {
          receptionist_id: recResult.insertId,
          user_id: userId,
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          phone_number: normalizedPhone,
        };
      } else if (role === "lab_technician") {
        const techStatus =
          availability_status === "unavailable" ? "unavailable" : "available";
        const [techResult] = await connection.execute(
          `INSERT INTO lab_technician (user_id, first_name, last_name, phone_number, specialization, availability_status)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            userId,
            normalizedFirstName,
            normalizedLastName,
            normalizedPhone,
            normalizedSpecialization,
            techStatus,
          ],
        );
        profile = {
          lab_technician_id: techResult.insertId,
          user_id: userId,
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          phone_number: normalizedPhone,
          specialization: normalizedSpecialization,
          availability_status: techStatus,
        };
      } else if (role === "pharmacist") {
        const [pharmResult] = await connection.execute(
          `INSERT INTO pharmacist (user_id, first_name, last_name, phone_number, licence_number)
           VALUES (?, ?, ?, ?, ?)`,
          [
            userId,
            normalizedFirstName,
            normalizedLastName,
            normalizedPhone,
            normalizedLicenceNumber,
          ],
        );
        profile = {
          pharmacist_id: pharmResult.insertId,
          user_id: userId,
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          phone_number: normalizedPhone,
          licence_number: normalizedLicenceNumber,
        };
      }

      await connection.commit();

      return {
        user_id: userId,
        email: normalizedEmail,
        role,
        department: normalizedDept,
        is_active: Boolean(is_active),
        profile,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async createPatient({
    email,
    hashed_password,
    department = null,
    is_active = true,
    first_name,
    last_name,
    date_of_birth = null,
    phone_number = null,
    demographic_region,
  }) {
    const normalizedEmail = requireTrimmedString(email, "email").toLowerCase();
    const normalizedDept =
      typeof department === "string" && department.trim()
        ? department.trim()
        : null;

    const normalizedFirstName = requireTrimmedString(first_name, "first_name");
    const normalizedLastName = requireTrimmedString(last_name, "last_name");
    const normalizedRegion = requireTrimmedString(
      demographic_region,
      "demographic_region",
    );
    const normalizedPhone =
      typeof phone_number === "string" && phone_number.trim()
        ? phone_number.trim()
        : null;
    const normalizedDob =
      typeof date_of_birth === "string" && date_of_birth.trim()
        ? date_of_birth.trim()
        : null;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const hashPassword = await bcrypt.hash(hashed_password, 10);

      const [userResult] = await connection.execute(
        `INSERT INTO users (email, hashed_password, role, department, is_active)
         VALUES (?, ?, ?, ?, ?)`,
        [normalizedEmail, hashPassword, "patient", normalizedDept, is_active],
      );

      const userId = userResult.insertId;

      const [patientResult] = await connection.execute(
        `INSERT INTO patient (
          user_id,
          first_name,
          last_name,
          date_of_birth,
          phone_number,
          demographic_region
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          normalizedFirstName,
          normalizedLastName,
          normalizedDob,
          normalizedPhone,
          normalizedRegion,
        ],
      );

      await connection.commit();

      return {
        user_id: userId,
        email: normalizedEmail,
        role: "patient",
        department: normalizedDept,
        is_active: Boolean(is_active),
        profile: {
          patient_id: patientResult.insertId,
          user_id: userId,
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          date_of_birth: normalizedDob,
          phone_number: normalizedPhone,
          demographic_region: normalizedRegion,
        },
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static patientCreate(data) {
    return this.createPatient(data);
  }

  static async findById(user_id) {
    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE user_id = ? LIMIT 1",
      [user_id],
    );
    return rows[0] || null;
  }

  static async findByEmail(email) {
    if (typeof email !== "string" || !email.trim()) {
      return null;
    }
    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE email = ? LIMIT 1",
      [email.trim().toLowerCase()],
    );
    return rows[0] || null;
  }

  static async findByDepartment(department) {
    if (!department || !department.trim()) {
      return [];
    }

    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE department = ?",
      [department.trim()],
    );
    return rows;
  }

  static async updateEmail(user_id, email) {
    if (!email || typeof email !== "string" || !email.trim()) {
      throw new Error("A valid email is required");
    }
    const normalizedEmail = email.trim().toLowerCase();
    await pool.execute("UPDATE users SET email = ? WHERE user_id = ?", [
      normalizedEmail,
      user_id,
    ]);
    return this.findById(user_id);
  }

  static async updatePassword(user_id, hashed_password) {
    if (
      !hashed_password ||
      typeof hashed_password !== "string" ||
      hashed_password.length < 8
    ) {
      throw new Error("Password must be at least 8 characters long");
    }

    const hashPassword = await bcrypt.hash(hashed_password, 10);
    const [result] = await pool.execute(
      "UPDATE users SET hashed_password = ? WHERE user_id = ?",
      [hashPassword, user_id],
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(user_id);
  }

  static async updateDepartment(user_id, department) {
    const normalizedDepartment =
      typeof department === "string" ? department.trim() || null : null;

    const [result] = await pool.execute(
      "UPDATE users SET department = ? WHERE user_id = ?",
      [normalizedDepartment, user_id],
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(user_id);
  }

  static async updateIsActive(user_id, is_active) {
    if (typeof is_active !== "boolean") {
      throw new Error("is_active must be a boolean");
    }

    const [result] = await pool.execute(
      "UPDATE users SET is_active = ? WHERE user_id = ?",
      [is_active, user_id],
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(user_id);
  }
}
