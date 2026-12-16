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

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute(
        "SELECT bill_id FROM bill WHERE bill_id = ? FOR UPDATE",
        [billId],
      );
      const [results] = await connection.execute(
        `INSERT INTO bill_item (bill_id, service_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [billId, serviceId, normalizedQuantity, normalizedUnitPrice],
      );
      await this.refreshBillTotal(connection, billId);
      const [rows] = await connection.execute(
        "SELECT * FROM bill_item WHERE bill_item_id = ? LIMIT 1",
        [results.insertId],
      );
      await connection.commit();
      return attachLineTotal(rows[0] || null);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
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
    if (updates.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [existingRows] = await connection.execute(
        "SELECT bill_id FROM bill_item WHERE bill_item_id = ?",
        [id],
      );
      if (existingRows.length === 0) {
        await connection.rollback();
        return null;
      }
      const billId = existingRows[0].bill_id;
      await connection.execute(
        "SELECT bill_id FROM bill WHERE bill_id = ? FOR UPDATE",
        [billId],
      );
      await connection.execute(
        `UPDATE bill_item SET ${updates.join(", ")} WHERE bill_item_id = ?`,
        params,
      );
      await this.refreshBillTotal(connection, billId);
      const [rows] = await connection.execute(
        "SELECT * FROM bill_item WHERE bill_item_id = ? LIMIT 1",
        [id],
      );
      await connection.commit();
      return attachLineTotal(rows[0] || null);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async deleteBillItem(bill_item_id) {
    const id = normalizePositiveInt(bill_item_id, "bill_item_id");
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        "SELECT bill_id FROM bill_item WHERE bill_item_id = ?",
        [id],
      );
      if (rows.length === 0) {
        await connection.rollback();
        return false;
      }
      const billId = rows[0].bill_id;
      await connection.execute(
        "SELECT bill_id FROM bill WHERE bill_id = ? FOR UPDATE",
        [billId],
      );
      await connection.execute("DELETE FROM bill_item WHERE bill_item_id = ?", [id]);
      await this.refreshBillTotal(connection, billId);
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async refreshBillTotal(connection, billId) {
    await connection.execute(
      `UPDATE bill
       SET total_amount = (
         SELECT COALESCE(SUM(quantity * unit_price), 0)
         FROM bill_item WHERE bill_id = ?
       )
       WHERE bill_id = ?`,
      [billId, billId],
    );
  }
}
