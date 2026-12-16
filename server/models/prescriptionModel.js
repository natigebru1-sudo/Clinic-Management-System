import { pool } from "../config/db.js";

function normalizePositiveInt(value, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Valid ${label} is required`);
  }
  return num;
}

function normalizeNullablePositiveInt(value, label) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  return normalizePositiveInt(value, label);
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

function normalizeNullableString(value, label, maxLength = null) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") {
    throw new Error(`Valid ${label} is required`);
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (maxLength && trimmed.length > maxLength) {
    throw new Error(`${label} must be at most ${maxLength} characters`);
  }
  return trimmed;
}

const VALID_TRANSITIONS = {
  pending: new Set(["pending", "dispensed", "cancelled"]),
  dispensed: new Set(["dispensed"]),
  cancelled: new Set(["cancelled"]),
};

export class PrescriptionModel {
  static async create({
    patient_id,
    appointment_id = null,
    doctor_id,
    pharmacist_id = null,
    medication_name,
    dosage,
    instructions = null,
    status = "pending",
  }) {
    const patientId = normalizePositiveInt(patient_id, "patient_id");
    const appointmentId = normalizeNullablePositiveInt(
      appointment_id,
      "appointment_id",
    );
    const doctorId = normalizePositiveInt(doctor_id, "doctor_id");
    const pharmacistId = normalizeNullablePositiveInt(
      pharmacist_id,
      "pharmacist_id",
    );
    const medicationName = normalizeRequiredString(
      medication_name,
      "medication_name",
      255,
    );
    const normalizedDosage = normalizeRequiredString(dosage, "dosage", 150);
    const normalizedInstructions = normalizeNullableString(
      instructions,
      "instructions",
      500,
    );

    const dispensedAt = status === "dispensed" ? new Date() : null;

    const [result] = await pool.execute(
      `
      INSERT INTO prescription (
        patient_id,
        appointment_id,
        doctor_id,
        pharmacist_id,
        medication_name,
        dosage,
        instructions,
        status,
        dispensed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        patientId,
        appointmentId,
        doctorId,
        pharmacistId,
        medicationName,
        normalizedDosage,
        normalizedInstructions,
        status,
        dispensedAt,
      ],
    );

    return this.findById(result.insertId);
  }

  static async findAll({ doctor_id, pharmacist_id } = {}) {
    const conditions = [];
    const params = [];
    if (doctor_id !== undefined) {
      conditions.push("pr.doctor_id = ?");
      params.push(doctor_id);
    }
    if (pharmacist_id !== undefined) {
      conditions.push("pr.pharmacist_id = ?");
      params.push(pharmacist_id);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.execute(`
      SELECT
        pr.prescription_id,
        pr.patient_id,
        pr.appointment_id,
        pr.doctor_id,
        pr.pharmacist_id,
        pr.medication_name,
        pr.dosage,
        pr.instructions,
        pr.status,
        pr.dispensed_at,
        pr.created_at,
        pr.updated_at,
        p.user_id AS patient_user_id,
        p.first_name AS patient_first_name,
        p.last_name AS patient_last_name,
        d.first_name AS doctor_first_name,
        d.last_name AS doctor_last_name,
        ph.first_name AS pharmacist_first_name,
        ph.last_name AS pharmacist_last_name
      FROM prescription AS pr
      INNER JOIN patient AS p ON pr.patient_id = p.patient_id
      INNER JOIN doctor AS d ON pr.doctor_id = d.doctor_id
      LEFT JOIN pharmacist AS ph ON pr.pharmacist_id = ph.pharmacist_id
      ${whereClause}
      ORDER BY pr.prescription_id DESC
    `, params);
    return rows;
  }

  static async findById(prescription_id) {
    const id = normalizePositiveInt(prescription_id, "prescription_id");
    const [rows] = await pool.execute(
      `
      SELECT
        pr.prescription_id,
        pr.patient_id,
        pr.appointment_id,
        pr.doctor_id,
        pr.pharmacist_id,
        pr.medication_name,
        pr.dosage,
        pr.instructions,
        pr.status,
        pr.dispensed_at,
        pr.created_at,
        pr.updated_at,
        p.user_id AS patient_user_id,
        p.first_name AS patient_first_name,
        p.last_name AS patient_last_name,
        d.first_name AS doctor_first_name,
        d.last_name AS doctor_last_name,
        ph.first_name AS pharmacist_first_name,
        ph.last_name AS pharmacist_last_name
      FROM prescription AS pr
      INNER JOIN patient AS p ON pr.patient_id = p.patient_id
      INNER JOIN doctor AS d ON pr.doctor_id = d.doctor_id
      LEFT JOIN pharmacist AS ph ON pr.pharmacist_id = ph.pharmacist_id
      WHERE pr.prescription_id = ?
      LIMIT 1
      `,
      [id],
    );
    return rows[0] || null;
  }

  static async findByPatientId(patient_id) {
    const patientId = normalizePositiveInt(patient_id, "patient_id");
    const [rows] = await pool.execute(
      `
      SELECT
        pr.*,
        p.user_id AS patient_user_id,
        d.first_name AS doctor_first_name,
        d.last_name AS doctor_last_name,
        ph.first_name AS pharmacist_first_name,
        ph.last_name AS pharmacist_last_name
      FROM prescription AS pr
      INNER JOIN patient AS p ON pr.patient_id = p.patient_id
      INNER JOIN doctor AS d ON pr.doctor_id = d.doctor_id
      LEFT JOIN pharmacist AS ph ON pr.pharmacist_id = ph.pharmacist_id
      WHERE pr.patient_id = ?
      ORDER BY pr.prescription_id DESC
      `,
      [patientId],
    );
    return rows;
  }

  static async update(prescription_id, fields = {}) {
    const id = normalizePositiveInt(prescription_id, "prescription_id");
    const existing = await this.findById(id);
    if (!existing) return null;

    const nextStatus = fields.status ?? existing.status;
    const allowedNext = VALID_TRANSITIONS[existing.status];
    if (!allowedNext || !allowedNext.has(nextStatus)) {
      throw new Error(
        `Invalid status transition from ${existing.status} to ${nextStatus}`,
      );
    }

    const nextMedicationName =
      fields.medication_name !== undefined
        ? normalizeRequiredString(
            fields.medication_name,
            "medication_name",
            255,
          )
        : existing.medication_name;

    const nextDosage =
      fields.dosage !== undefined
        ? normalizeRequiredString(fields.dosage, "dosage", 150)
        : existing.dosage;

    const nextInstructions =
      fields.instructions !== undefined
        ? normalizeNullableString(fields.instructions, "instructions", 500)
        : existing.instructions;

    const nextPharmacistId =
      fields.pharmacist_id !== undefined
        ? normalizeNullablePositiveInt(fields.pharmacist_id, "pharmacist_id")
        : existing.pharmacist_id;

    const nextDispensedAt =
      nextStatus === "dispensed"
        ? existing.dispensed_at || new Date()
        : existing.dispensed_at;

    await pool.execute(
      `
      UPDATE prescription
      SET
        pharmacist_id = ?,
        medication_name = ?,
        dosage = ?,
        instructions = ?,
        status = ?,
        dispensed_at = ?
      WHERE prescription_id = ?
      `,
      [
        nextPharmacistId,
        nextMedicationName,
        nextDosage,
        nextInstructions,
        nextStatus,
        nextDispensedAt,
        id,
      ],
    );

    return this.findById(id);
  }
}
