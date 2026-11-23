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

export class PrescriptionModel {
  static async createPrescription({
    patient_id,
    doctor_id,
    appointment_id = null,
    medication,
    dosage,
    instructions,
  }) {
    const patientId = normalizePositiveInt(patient_id, "patient_id");
    const doctorId = normalizePositiveInt(doctor_id, "doctor_id");
    const appointmentId = normalizeNullablePositiveInt(
      appointment_id,
      "appointment_id",
    );
    const normalizedMedication = normalizeRequiredString(
      medication,
      "medication",
    );
    const normalizedDosage = normalizeRequiredString(dosage, "dosage");
    const normalizedInstructions = normalizeRequiredString(
      instructions,
      "instructions",
    );

    const [results] = await pool.execute(
      `INSERT INTO prescription (
        patient_id,
        doctor_id,
        appointment_id,
        medication,
        dosage,
        instructions
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        doctorId,
        appointmentId,
        normalizedMedication,
        normalizedDosage,
        normalizedInstructions,
      ],
    );

    return this.findById(results.insertId);
  }

  static async findById(prescription_id) {
    const id = normalizePositiveInt(prescription_id, "prescription_id");
    const [rows] = await pool.execute(
      "SELECT * FROM prescription WHERE prescription_id = ? LIMIT 1",
      [id],
    );
    return rows[0] || null;
  }

  static async findByFilters({ patient_id, doctor_id, appointment_id } = {}) {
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

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.execute(
      `SELECT * FROM prescription ${whereClause} ORDER BY created_at DESC, prescription_id DESC`,
      params,
    );
    return rows;
  }

  static async updatePrescription(prescription_id, fields) {
    const id = normalizePositiveInt(prescription_id, "prescription_id");
    const updates = [];
    const params = [];

    if (fields.appointment_id !== undefined) {
      updates.push("appointment_id = ?");
      params.push(
        normalizeNullablePositiveInt(fields.appointment_id, "appointment_id"),
      );
    }
    if (fields.medication !== undefined) {
      updates.push("medication = ?");
      params.push(normalizeRequiredString(fields.medication, "medication"));
    }
    if (fields.dosage !== undefined) {
      updates.push("dosage = ?");
      params.push(normalizeRequiredString(fields.dosage, "dosage"));
    }
    if (fields.instructions !== undefined) {
      updates.push("instructions = ?");
      params.push(normalizeRequiredString(fields.instructions, "instructions"));
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    const [results] = await pool.execute(
      `UPDATE prescription SET ${updates.join(", ")} WHERE prescription_id = ?`,
      params,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
