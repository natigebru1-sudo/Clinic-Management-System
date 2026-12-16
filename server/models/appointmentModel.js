import { pool } from "../config/db.js";

const VALID_APPOINTMENT_STATUSES = ["scheduled", "completed", "cancelled"];

function normalizePositiveInt(value, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Valid ${label} is required`);
  }
  return num;
}

function normalizeAppointmentDate(value) {
  let dateStr;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    dateStr = value.toISOString().slice(0, 10);
  } else if (typeof value === "string") {
    dateStr = value.trim();
  } else {
    throw new Error("Valid appointment_date is required");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error("appointment_date must be in YYYY-MM-DD format");
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error("Invalid calendar date for appointment_date");
  }

  return dateStr;
}

function normalizeAppointmentTime(value) {
  if (typeof value !== "string") {
    throw new Error("Valid appointment_time is required");
  }

  const trimmed = value.trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(trimmed)) {
    throw new Error("appointment_time must be in HH:MM or HH:MM:SS format");
  }

  return trimmed.length === 5 ? `${trimmed}:00` : trimmed;
}

function normalizeAppointmentStatus(status = "scheduled") {
  if (
    typeof status !== "string" ||
    !VALID_APPOINTMENT_STATUSES.includes(status.trim())
  ) {
    throw new Error(
      `Invalid status. Expected one of: ${VALID_APPOINTMENT_STATUSES.join(", ")}`,
    );
  }
  return status.trim();
}

export class AppointmentModel {
  static async hasDoctorConflict({
    doctor_id,
    appointment_date,
    appointment_time,
    exclude_appointment_id = null,
  }) {
    const doctorId = normalizePositiveInt(doctor_id, "doctor_id");
    const normalizedDate = normalizeAppointmentDate(appointment_date);
    const normalizedTime = normalizeAppointmentTime(appointment_time);

    let query = `
      SELECT appointment_id
      FROM appointment
      WHERE doctor_id = ?
        AND appointment_date = ?
        AND appointment_time = ?
        AND status = 'scheduled'
    `;
    const params = [doctorId, normalizedDate, normalizedTime];

    if (
      exclude_appointment_id !== null &&
      exclude_appointment_id !== undefined
    ) {
      query += " AND appointment_id <> ?";
      params.push(
        normalizePositiveInt(exclude_appointment_id, "appointment_id"),
      );
    }

    query += " LIMIT 1";

    const [rows] = await pool.execute(query, params);
    return rows.length > 0;
  }

  static async createAppointment({
    patient_id,
    doctor_id,
    appointment_date,
    appointment_time,
    reason = null,
    status = "scheduled",
  }) {
    const patientId = normalizePositiveInt(patient_id, "patient_id");
    const doctorId = normalizePositiveInt(doctor_id, "doctor_id");
    const normalizedDate = normalizeAppointmentDate(appointment_date);
    const normalizedTime = normalizeAppointmentTime(appointment_time);
    const normalizedStatus = normalizeAppointmentStatus(status);

    const [results] = await pool.execute(
      `INSERT INTO appointment (
        patient_id,
        doctor_id,
        appointment_date,
        appointment_time,
        reason,
        status
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [patientId, doctorId, normalizedDate, normalizedTime, reason, normalizedStatus],
    );

    return this.findById(results.insertId);
  }

  static async findById(appointment_id) {
    const id = normalizePositiveInt(appointment_id, "appointment_id");
    const [rows] = await pool.execute(
      "SELECT * FROM appointment WHERE appointment_id = ? LIMIT 1",
      [id],
    );
    return rows[0] || null;
  }

  static async findByFilters({
    patient_id,
    doctor_id,
    appointment_date,
    status,
  } = {}) {
    const conditions = [];
    const params = [];

    if (patient_id !== undefined) {
      conditions.push("patient_id = ?");
      params.push(normalizePositiveInt(patient_id, "patient_id"));
    }
    if (doctor_id !== undefined) {
      conditions.push("doctor_id = ?");
      params.push(normalizePositiveInt(doctor_id, "doctor_id"));
    }
    if (appointment_date !== undefined) {
      conditions.push("appointment_date = ?");
      params.push(normalizeAppointmentDate(appointment_date));
    }
    if (status !== undefined) {
      conditions.push("status = ?");
      params.push(normalizeAppointmentStatus(status));
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.execute(
      `SELECT * FROM appointment ${whereClause} ORDER BY appointment_date ASC, appointment_time ASC`,
      params,
    );
    return rows;
  }

  static async updateAppointment(appointment_id, fields) {
    const id = normalizePositiveInt(appointment_id, "appointment_id");
    const updates = [];
    const params = [];

    if (fields.doctor_id !== undefined) {
      updates.push("doctor_id = ?");
      params.push(normalizePositiveInt(fields.doctor_id, "doctor_id"));
    }
    if (fields.appointment_date !== undefined) {
      updates.push("appointment_date = ?");
      params.push(normalizeAppointmentDate(fields.appointment_date));
    }
    if (fields.appointment_time !== undefined) {
      updates.push("appointment_time = ?");
      params.push(normalizeAppointmentTime(fields.appointment_time));
    }
    if (fields.reason !== undefined) {
      updates.push("reason = ?");
      params.push(fields.reason);
    }
    if (fields.status !== undefined) {
      updates.push("status = ?");
      params.push(normalizeAppointmentStatus(fields.status));
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    const [results] = await pool.execute(
      `UPDATE appointment SET ${updates.join(", ")} WHERE appointment_id = ?`,
      params,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateStatus(appointment_id, status) {
    const id = normalizePositiveInt(appointment_id, "appointment_id");
    const normalizedStatus = normalizeAppointmentStatus(status);

    const [results] = await pool.execute(
      "UPDATE appointment SET status = ? WHERE appointment_id = ?",
      [normalizedStatus, id],
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
