import { pool } from "../config/db.js";

const STATUSES = new Set(["assigned", "in_progress", "completed", "cancelled"]);

function normalizePositiveInt(value, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) {
    throw new Error(`Valid ${label} is required`);
  }
  return number;
}

function normalizeNullablePositiveInt(value, label) {
  if (value === undefined || value === null || value === "") return null;
  return normalizePositiveInt(value, label);
}

function normalizeStatus(value) {
  if (!STATUSES.has(value)) {
    throw new Error(`Invalid status. Expected one of: ${[...STATUSES].join(", ")}`);
  }
  return value;
}

function normalizeTimestamp(value) {
  if (value === undefined || value === null || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("administered_at must be a valid date and time");
  }
  return date;
}

function normalizeCareNotes(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new Error("care_notes must be text");
  const notes = value.trim();
  if (notes.length > 5000) throw new Error("care_notes must be at most 5000 characters");
  return notes || null;
}

const SELECT_ASSIGNMENTS = `
  SELECT
    a.assignment_id,
    a.patient_id,
    a.doctor_id,
    a.nurse_id,
    a.appointment_id,
    a.prescription_id,
    a.care_notes,
    a.status,
    a.administered_at,
    a.created_at,
    a.updated_at,
    p.first_name AS patient_first_name,
    p.last_name AS patient_last_name,
    d.first_name AS doctor_first_name,
    d.last_name AS doctor_last_name,
    n.first_name AS nurse_first_name,
    n.last_name AS nurse_last_name
  FROM nurse_patient_assignment AS a
  INNER JOIN patient AS p ON p.patient_id = a.patient_id
  LEFT JOIN doctor AS d ON d.doctor_id = a.doctor_id
  INNER JOIN nurse AS n ON n.nurse_id = a.nurse_id
`;

export class NursePatientAssignmentModel {
  static async create(fields = {}) {
    const patientId = normalizePositiveInt(fields.patient_id, "patient_id");
    const doctorId = normalizeNullablePositiveInt(fields.doctor_id, "doctor_id");
    const nurseId = normalizePositiveInt(fields.nurse_id, "nurse_id");
    const appointmentId = normalizeNullablePositiveInt(fields.appointment_id, "appointment_id");
    const prescriptionId = normalizeNullablePositiveInt(fields.prescription_id, "prescription_id");
    const status = normalizeStatus(fields.status ?? "assigned");
    let administeredAt = normalizeTimestamp(fields.administered_at);
    if (status === "completed" && administeredAt === null) administeredAt = new Date();

    const [result] = await pool.execute(
      `INSERT INTO nurse_patient_assignment (
        patient_id, doctor_id, nurse_id, appointment_id, prescription_id,
        care_notes, status, administered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        doctorId,
        nurseId,
        appointmentId,
        prescriptionId,
        normalizeCareNotes(fields.care_notes),
        status,
        administeredAt,
      ],
    );
    return this.findById(result.insertId);
  }

  static async findAll(filters = {}) {
    const conditions = [];
    const params = [];
    for (const field of ["patient_id", "doctor_id", "nurse_id", "appointment_id", "prescription_id"]) {
      if (filters[field] !== undefined) {
        conditions.push(`a.${field} = ?`);
        params.push(normalizePositiveInt(filters[field], field));
      }
    }
    if (filters.status !== undefined) {
      conditions.push("a.status = ?");
      params.push(normalizeStatus(filters.status));
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.execute(
      `${SELECT_ASSIGNMENTS} ${where} ORDER BY a.assignment_id DESC`,
      params,
    );
    return rows;
  }

  static async findById(assignmentId) {
    const id = normalizePositiveInt(assignmentId, "assignment_id");
    const [rows] = await pool.execute(
      `${SELECT_ASSIGNMENTS} WHERE a.assignment_id = ? LIMIT 1`,
      [id],
    );
    return rows[0] || null;
  }

  static async update(assignmentId, fields = {}) {
    const id = normalizePositiveInt(assignmentId, "assignment_id");
    const updates = [];
    const params = [];
    const setters = {
      patient_id: (value) => normalizePositiveInt(value, "patient_id"),
      doctor_id: (value) => normalizeNullablePositiveInt(value, "doctor_id"),
      nurse_id: (value) => normalizePositiveInt(value, "nurse_id"),
      appointment_id: (value) => normalizeNullablePositiveInt(value, "appointment_id"),
      prescription_id: (value) => normalizeNullablePositiveInt(value, "prescription_id"),
      care_notes: normalizeCareNotes,
      status: normalizeStatus,
      administered_at: normalizeTimestamp,
    };

    for (const [field, normalize] of Object.entries(setters)) {
      if (Object.hasOwn(fields, field)) {
        updates.push(`${field} = ?`);
        params.push(normalize(fields[field]));
      }
    }
    if (fields.status === "completed" && !Object.hasOwn(fields, "administered_at")) {
      updates.push("administered_at = COALESCE(administered_at, CURRENT_TIMESTAMP)");
    }
    if (updates.length === 0) throw new Error("At least one field must be provided");

    await pool.execute(
      `UPDATE nurse_patient_assignment SET ${updates.join(", ")} WHERE assignment_id = ?`,
      [...params, id],
    );
    return this.findById(id);
  }

  static async delete(assignmentId) {
    const id = normalizePositiveInt(assignmentId, "assignment_id");
    const [result] = await pool.execute(
      "DELETE FROM nurse_patient_assignment WHERE assignment_id = ?",
      [id],
    );
    return result.affectedRows > 0;
  }
}
