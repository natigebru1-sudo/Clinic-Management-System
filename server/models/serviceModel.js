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

function normalizeMoney(value, label = "cost") {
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

function normalizeBoolean(value, label = "is_active") {
  if (typeof value === "boolean") {
    return value;
  }
  if (value === 1 || value === 0) {
    return Boolean(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim().toLowerCase();
    if (trimmed === "true" || trimmed === "1") return true;
    if (trimmed === "false" || trimmed === "0") return false;
  }
  throw new Error(`Valid boolean ${label} is required`);
}

export class ServiceModel {
  static async createService({ clinical_procedure, cost, is_active = true }) {
    const normalizedProcedure = normalizeRequiredString(
      clinical_procedure,
      "clinical_procedure",
    );
    const normalizedCost = normalizeMoney(cost, "cost");
    const normalizedActive = normalizeBoolean(is_active, "is_active");

    const [results] = await pool.execute(
      `INSERT INTO service (
        clinical_procedure,
        cost,
        is_active
      ) VALUES (?, ?, ?)`,
      [normalizedProcedure, normalizedCost, normalizedActive],
    );

    return this.findById(results.insertId);
  }

  static async findById(service_id) {
    const id = normalizePositiveInt(service_id, "service_id");
    const [rows] = await pool.execute(
      "SELECT * FROM service WHERE service_id = ? LIMIT 1",
      [id],
    );
    return rows[0] || null;
  }

  static async findAll({ is_active } = {}) {
    if (is_active !== undefined) {
      const normalizedActive = normalizeBoolean(is_active, "is_active");
      const [rows] = await pool.execute(
        "SELECT * FROM service WHERE is_active = ? ORDER BY service_id ASC",
        [normalizedActive],
      );
      return rows;
    }

    const [rows] = await pool.execute(
      "SELECT * FROM service ORDER BY service_id ASC",
    );
    return rows;
  }

  static async updateService(service_id, fields) {
    const id = normalizePositiveInt(service_id, "service_id");
    const updates = [];
    const params = [];

    if (fields.clinical_procedure !== undefined) {
      updates.push("clinical_procedure = ?");
      params.push(
        normalizeRequiredString(
          fields.clinical_procedure,
          "clinical_procedure",
        ),
      );
    }
    if (fields.cost !== undefined) {
      updates.push("cost = ?");
      params.push(normalizeMoney(fields.cost, "cost"));
    }
    if (fields.is_active !== undefined) {
      updates.push("is_active = ?");
      params.push(normalizeBoolean(fields.is_active, "is_active"));
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    const [results] = await pool.execute(
      `UPDATE service SET ${updates.join(", ")} WHERE service_id = ?`,
      params,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async updateStatus(service_id, is_active) {
    const id = normalizePositiveInt(service_id, "service_id");
    const normalizedActive = normalizeBoolean(is_active, "is_active");

    const [results] = await pool.execute(
      "UPDATE service SET is_active = ? WHERE service_id = ?",
      [normalizedActive, id],
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }
}
