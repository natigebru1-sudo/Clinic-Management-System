import { pool } from "../config/db.js";

function normalizePositiveInt(value, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Valid ${label} is required`);
  }
  return num;
}

function normalizeNullablePositiveInt(value, label) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  return normalizePositiveInt(value, label);
}

function normalizeRequiredString(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Valid ${label} is required`);
  }
  return value.trim();
}

function normalizeVisitDate(value) {
  let dateStr;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    dateStr = value.toISOString().slice(0, 10);
  } else if (typeof value === "string") {
    dateStr = value.trim();
  } else {
    throw new Error("Valid visit_date is required");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error("visit_date must be in YYYY-MM-DD format");
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error("Invalid calendar date for visit_date");
  }

  return dateStr;
}

export class MedicalRecordModel {
  static async createMedicalRecord({
    patient_id,
    doctor_id,
    appointment_id = null,
    visit_date,
    diagnosis,
    treatment,
  }) {
    const patientId = normalizePositiveInt(patient_id, "patient_id");
    const doctorId = normalizePositiveInt(doctor_id, "doctor_id");
    const appointmentId = normalizeNullablePositiveInt(
      appointment_id,
      "appointment_id",
    );
    const normalizedVisitDate = normalizeVisitDate(visit_date);
    const normalizedDiagnosis = normalizeRequiredString(diagnosis, "diagnosis");
    const normalizedTreatment = normalizeRequiredString(treatment, "treatment");

    const [results] = await pool.execute(
      `INSERT INTO medical_record (
        patient_id,
        doctor_id,
        appointment_id,
        visit_date,
        diagnosis,
        treatment
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        doctorId,
        appointmentId,
        normalizedVisitDate,
        normalizedDiagnosis,
        normalizedTreatment,
      ],
    );

    return this.findById(results.insertId);
  }

  static async findById(record_id) {
    const id = normalizePositiveInt(record_id, "record_id");
    const [rows] = await pool.execute(
      "SELECT * FROM medical_record WHERE record_id = ? LIMIT 1",
      [id],
    );
    return rows[0] || null;
  }

  static async findByFilters({
    patient_id,
    doctor_id,
    appointment_id,
    visit_date,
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
    if (appointment_id !== undefined) {
      conditions.push("appointment_id = ?");
      params.push(normalizePositiveInt(appointment_id, "appointment_id"));
    }
    if (visit_date !== undefined) {
      conditions.push("visit_date = ?");
      params.push(normalizeVisitDate(visit_date));
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.execute(
      `SELECT * FROM medical_record ${whereClause} ORDER BY visit_date DESC, record_id DESC`,
      params,
    );
    return rows;
  }

  static async updateMedicalRecord(record_id, fields) {
    const id = normalizePositiveInt(record_id, "record_id");
    const updates = [];
    const params = [];

    if (fields.appointment_id !== undefined) {
      updates.push("appointment_id = ?");
      params.push(
        normalizeNullablePositiveInt(fields.appointment_id, "appointment_id"),
      );
    }
    if (fields.visit_date !== undefined) {
      updates.push("visit_date = ?");
      params.push(normalizeVisitDate(fields.visit_date));
    }
    if (fields.diagnosis !== undefined) {
      updates.push("diagnosis = ?");
      params.push(normalizeRequiredString(fields.diagnosis, "diagnosis"));
    }
    if (fields.treatment !== undefined) {
      updates.push("treatment = ?");
      params.push(normalizeRequiredString(fields.treatment, "treatment"));
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    const [results] = await pool.execute(
      `UPDATE medical_record SET ${updates.join(", ")} WHERE record_id = ?`,
      params,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
