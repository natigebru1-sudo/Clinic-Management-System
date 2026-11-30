import { pool } from "../config/db.js";

const VALID_BILL_STATUSES = ["pending", "paid", "cancelled"];
const VALID_PAYMENT_METHODS = ["cash", "credit_card", "insurance"];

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

function normalizeMoney(value, label = "total_amount") {
  const num = Number(value);
  if (
    typeof value === "boolean" ||
    value === "" ||
    value === null ||
    value === undefined ||
    Number.isNaN(num) ||
    !Number.isFinite(num) ||
    num < 0
  ) {
    throw new Error(`Valid non-negative ${label} is required`);
  }
  return Number(num.toFixed(2));
}

function normalizeBillDate(value) {
  if (value === undefined || value === null) {
    return new Date().toISOString().slice(0, 10);
  }

  let dateStr;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    dateStr = value.toISOString().slice(0, 10);
  } else if (typeof value === "string") {
    dateStr = value.trim();
  } else {
    throw new Error("Valid date is required");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error("date must be in YYYY-MM-DD format");
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error("Invalid calendar date for date");
  }

  return dateStr;
}

function normalizeBillStatus(status = "pending") {
  if (
    typeof status !== "string" ||
    !VALID_BILL_STATUSES.includes(status.trim())
  ) {
    throw new Error(
      `Invalid status. Expected one of: ${VALID_BILL_STATUSES.join(", ")}`,
    );
  }
  return status.trim();
}

function normalizePaymentMethod(method) {
  if (method === undefined || method === null || method === "") {
    return null;
  }
  if (
    typeof method !== "string" ||
    !VALID_PAYMENT_METHODS.includes(method.trim())
  ) {
    throw new Error(
      `Invalid payment_method. Expected one of: ${VALID_PAYMENT_METHODS.join(", ")}`,
    );
  }
  return method.trim();
}

export class BillModel {
  static async createBill({
    patient_id,
    appointment_id = null,
    date,
    total_amount = 0,
    status = "pending",
    payment_method = null,
  }) {
    const patientId = normalizePositiveInt(patient_id, "patient_id");
    const appointmentId = normalizeNullablePositiveInt(
      appointment_id,
      "appointment_id",
    );
    const normalizedDate = normalizeBillDate(date);
    const normalizedAmount = normalizeMoney(total_amount, "total_amount");
    const normalizedStatus = normalizeBillStatus(status);
    const normalizedPaymentMethod = normalizePaymentMethod(payment_method);
    if (normalizedStatus === "paid" && !normalizedPaymentMethod) {
      throw new Error("payment_method is required for a paid bill");
    }

    const [results] = await pool.execute(
      `INSERT INTO bill (
        patient_id,
        appointment_id,
        date,
        total_amount,
        status,
        payment_method
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        appointmentId,
        normalizedDate,
        normalizedAmount,
        normalizedStatus,
        normalizedPaymentMethod,
      ],
    );

    return this.findById(results.insertId);
  }

  static async findById(bill_id) {
    const id = normalizePositiveInt(bill_id, "bill_id");
    const [rows] = await pool.execute(
      "SELECT * FROM bill WHERE bill_id = ? LIMIT 1",
      [id],
    );
    return rows[0] || null;
  }

  static async findByFilters({
    patient_id,
    appointment_id,
    status,
    payment_method,
    date,
  } = {}) {
    const conditions = [];
    const params = [];

    if (patient_id !== undefined) {
      conditions.push("patient_id = ?");
      params.push(normalizePositiveInt(patient_id, "patient_id"));
    }
    if (appointment_id !== undefined) {
      conditions.push("appointment_id = ?");
      params.push(normalizePositiveInt(appointment_id, "appointment_id"));
    }
    if (status !== undefined) {
      conditions.push("status = ?");
      params.push(normalizeBillStatus(status));
    }
    if (payment_method !== undefined) {
      conditions.push("payment_method = ?");
      params.push(normalizePaymentMethod(payment_method));
    }
    if (date !== undefined) {
      conditions.push("date = ?");
      params.push(normalizeBillDate(date));
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.execute(
      `SELECT * FROM bill ${whereClause} ORDER BY date DESC, bill_id DESC`,
      params,
    );
    return rows;
  }

  static async updatePayment(bill_id, { status, payment_method }) {
    const id = normalizePositiveInt(bill_id, "bill_id");
    const normalizedStatus = normalizeBillStatus(status);
    const normalizedPaymentMethod = normalizePaymentMethod(payment_method);
    const existing = await this.findById(id);
    if (!existing) return null;

    const allowedTransitions = {
      pending: new Set(["pending", "paid", "cancelled"]),
      paid: new Set(["paid"]),
      cancelled: new Set(["cancelled"]),
    };
    if (!allowedTransitions[existing.status]?.has(normalizedStatus)) {
      throw new Error(
        `Invalid status transition from ${existing.status} to ${normalizedStatus}`,
      );
    }
    if (normalizedStatus === "paid" && !normalizedPaymentMethod) {
      throw new Error("payment_method is required for a paid bill");
    }

    await pool.execute(
      "UPDATE bill SET status = ?, payment_method = ? WHERE bill_id = ?",
      [normalizedStatus, normalizedPaymentMethod, id],
    );

    return this.findById(id);
  }

  static async updateTotalAmount(bill_id, total_amount) {
    const id = normalizePositiveInt(bill_id, "bill_id");
    const normalizedAmount = normalizeMoney(total_amount, "total_amount");

    const [results] = await pool.execute(
      "UPDATE bill SET total_amount = ? WHERE bill_id = ?",
      [normalizedAmount, id],
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
