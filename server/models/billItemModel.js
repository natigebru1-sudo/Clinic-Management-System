import { pool } from "../config/db.js";

function normalizePositiveInt(value, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Valid ${label} is required`);
  }
  return num;
}

function normalizeMoney(value, label = "unit_price") {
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

function attachLineTotal(row) {
  if (!row) return null;
  const quantity = Number(row.quantity);
  const unitPrice = Number(row.unit_price);
  return {
    ...row,
    line_total: Number((quantity * unitPrice).toFixed(2)),
  };
}

export class BillItemModel {
  static async createBillItem({
    bill_id,
    service_id,
    quantity = 1,
    unit_price,
  }) {
    const billId = normalizePositiveInt(bill_id, "bill_id");
    const serviceId = normalizePositiveInt(service_id, "service_id");
    const normalizedQuantity = normalizePositiveInt(quantity, "quantity");
    const normalizedUnitPrice = normalizeMoney(unit_price, "unit_price");

    const [results] = await pool.execute(
      `INSERT INTO bill_item (
        bill_id,
        service_id,
        quantity,
        unit_price
      ) VALUES (?, ?, ?, ?)`,
      [billId, serviceId, normalizedQuantity, normalizedUnitPrice],
    );

    return this.findById(results.insertId);
  }

  static async findById(bill_item_id) {
    const id = normalizePositiveInt(bill_item_id, "bill_item_id");
    const [rows] = await pool.execute(
      "SELECT * FROM bill_item WHERE bill_item_id = ? LIMIT 1",
      [id],
    );
    return attachLineTotal(rows[0] || null);
  }

  static async findByBillId(bill_id) {
    const billId = normalizePositiveInt(bill_id, "bill_id");
    const [rows] = await pool.execute(
      "SELECT * FROM bill_item WHERE bill_id = ? ORDER BY bill_item_id ASC",
      [billId],
    );
    return rows.map(attachLineTotal);
  }

  static async updateBillItem(bill_item_id, fields) {
    const id = normalizePositiveInt(bill_item_id, "bill_item_id");
    const updates = [];
    const params = [];

    if (fields.quantity !== undefined) {
      updates.push("quantity = ?");
      params.push(normalizePositiveInt(fields.quantity, "quantity"));
    }
    if (fields.unit_price !== undefined) {
      updates.push("unit_price = ?");
      params.push(normalizeMoney(fields.unit_price, "unit_price"));
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    const [results] = await pool.execute(
      `UPDATE bill_item SET ${updates.join(", ")} WHERE bill_item_id = ?`,
      params,
    );

    if (results.affectedRows === 0) return null;
    return this.findById(id);
  }

  static async deleteBillItem(bill_item_id) {
    const id = normalizePositiveInt(bill_item_id, "bill_item_id");
    const [results] = await pool.execute(
      "DELETE FROM bill_item WHERE bill_item_id = ?",
      [id],
    );
    return results.affectedRows > 0;
  }
}
