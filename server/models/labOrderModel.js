import { pool } from "../config/db.js";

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

const VALID_TRANSITIONS = {
  pending: new Set(["pending", "in_progress", "completed", "cancelled"]),
  in_progress: new Set(["in_progress", "completed", "cancelled"]),
  completed: new Set(["completed"]),
  cancelled: new Set(["cancelled"]),
};

export class LabOrderModel {
  static async create({
    patient_id,
    appointment_id = null,
    doctor_id,
    lab_technician_id = null,
    test_name,
    result = null,
    status = "pending",
  }) {
    const testName = normalizeRequiredString(test_name, "test_name", 255);
    const normalizedResult =
      typeof result === "string" && result.trim() ? result.trim() : null;

    if (status === "completed" && !normalizedResult) {
      throw new Error("result is required when status is completed");
    }

    const [insertResult] = await pool.execute(
      `
      INSERT INTO lab_order (
        patient_id,
        appointment_id,
        doctor_id,
        lab_technician_id,
        test_name,
        result,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        patient_id,
        appointment_id ?? null,
        doctor_id,
        lab_technician_id ?? null,
        testName,
        normalizedResult,
        status,
      ],
    );

    return this.findById(insertResult.insertId);
  }

  static async findAll({ doctor_id, lab_technician_id } = {}) {
    const conditions = [];
    const params = [];
    if (doctor_id !== undefined) {
      conditions.push("lo.doctor_id = ?");
      params.push(doctor_id);
    }
    if (lab_technician_id !== undefined) {
      conditions.push("lo.lab_technician_id = ?");
      params.push(lab_technician_id);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.execute(`
      SELECT
        lo.lab_order_id,
        lo.patient_id,
        lo.appointment_id,
        lo.doctor_id,
        lo.lab_technician_id,
        lo.test_name,
        lo.result,
        lo.status,
        lo.created_at,
        lo.updated_at,
        p.user_id AS patient_user_id,
        p.first_name AS patient_first_name,
        p.last_name AS patient_last_name,
        d.first_name AS doctor_first_name,
        d.last_name AS doctor_last_name,
        lt.first_name AS lab_technician_first_name,
        lt.last_name AS lab_technician_last_name
      FROM lab_order AS lo
      INNER JOIN patient AS p ON lo.patient_id = p.patient_id
      INNER JOIN doctor AS d ON lo.doctor_id = d.doctor_id
      LEFT JOIN lab_technician AS lt ON lo.lab_technician_id = lt.lab_technician_id
      ${whereClause}
      ORDER BY lo.lab_order_id DESC
    `, params);
    return rows;
  }

  static async findById(lab_order_id) {
    const [rows] = await pool.execute(
      `
      SELECT
        lo.lab_order_id,
        lo.patient_id,
        lo.appointment_id,
        lo.doctor_id,
        lo.lab_technician_id,
        lo.test_name,
        lo.result,
        lo.status,
        lo.created_at,
        lo.updated_at,
        p.user_id AS patient_user_id,
        p.first_name AS patient_first_name,
        p.last_name AS patient_last_name,
        d.first_name AS doctor_first_name,
        d.last_name AS doctor_last_name,
        lt.first_name AS lab_technician_first_name,
        lt.last_name AS lab_technician_last_name
      FROM lab_order AS lo
      INNER JOIN patient AS p ON lo.patient_id = p.patient_id
      INNER JOIN doctor AS d ON lo.doctor_id = d.doctor_id
      LEFT JOIN lab_technician AS lt ON lo.lab_technician_id = lt.lab_technician_id
      WHERE lo.lab_order_id = ?
      LIMIT 1
      `,
      [lab_order_id],
    );
    return rows[0] || null;
  }

  static async findByPatientId(patient_id) {
    const [rows] = await pool.execute(
      `
      SELECT
        lo.*,
        p.user_id AS patient_user_id,
        d.first_name AS doctor_first_name,
        d.last_name AS doctor_last_name,
        lt.first_name AS lab_technician_first_name,
        lt.last_name AS lab_technician_last_name
      FROM lab_order AS lo
      INNER JOIN patient AS p ON lo.patient_id = p.patient_id
      INNER JOIN doctor AS d ON lo.doctor_id = d.doctor_id
      LEFT JOIN lab_technician AS lt ON lo.lab_technician_id = lt.lab_technician_id
      WHERE lo.patient_id = ?
      ORDER BY lo.lab_order_id DESC
      `,
      [patient_id],
    );
    return rows;
  }

  static async update(lab_order_id, fields = {}) {
    const existing = await this.findById(lab_order_id);
    if (!existing) return null;

    const nextStatus = fields.status ?? existing.status;
    const allowedNext = VALID_TRANSITIONS[existing.status];
    if (!allowedNext || !allowedNext.has(nextStatus)) {
      throw new Error(
        `Invalid status transition from ${existing.status} to ${nextStatus}`,
      );
    }

    const nextResult =
      fields.result !== undefined
        ? typeof fields.result === "string" && fields.result.trim()
          ? fields.result.trim()
          : null
        : existing.result;

    if (nextStatus === "completed" && !nextResult) {
      throw new Error("result is required when marking lab order as completed");
    }

    const nextTechId =
      fields.lab_technician_id !== undefined
        ? fields.lab_technician_id
        : existing.lab_technician_id;

    const nextTestName =
      fields.test_name !== undefined
        ? normalizeRequiredString(fields.test_name, "test_name", 255)
        : existing.test_name;

    await pool.execute(
      `
      UPDATE lab_order
      SET lab_technician_id = ?, test_name = ?, result = ?, status = ?
      WHERE lab_order_id = ?
      `,
      [nextTechId, nextTestName, nextResult, nextStatus, lab_order_id],
    );

    return this.findById(lab_order_id);
  }
}
