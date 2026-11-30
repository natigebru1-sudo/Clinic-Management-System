import { BillItemModel } from "../models/billItemModel.js";
import { BillModel } from "../models/billModel.js";
import { ServiceModel } from "../models/serviceModel.js";
import { PatientModel } from "../models/patientModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "bill item ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

async function recalculateBillTotal(billId) {
  const items = await BillItemModel.findByBillId(billId);
  const total = items.reduce((sum, item) => sum + item.line_total, 0);
  await BillModel.updateTotalAmount(billId, Number(total.toFixed(2)));
  return Number(total.toFixed(2));
}

async function patientCanAccessBill(req, bill, res) {
  if (req.user?.role !== "patient") return true;
  const patient = await PatientModel.findByUserId(req.user.user_id);
  if (!patient) {
    res.status(404).json({ message: "Patient profile not found" });
    return false;
  }
  if (Number(bill.patient_id) !== Number(patient.patient_id)) {
    res.status(403).json({ message: "Forbidden" });
    return false;
  }
  return true;
}

export class BillItemController {
  static async createBillItem(req, res) {
    try {
      const { bill_id, service_id, quantity, unit_price } = req.body;

      const bill = await BillModel.findById(bill_id);
      if (!bill) {
        return res.status(404).json({ message: "Referenced bill not found" });
      }

      const service = await ServiceModel.findById(service_id);
      if (!service) {
        return res
          .status(404)
          .json({ message: "Referenced service not found" });
      }

      const billItem = await BillItemModel.createBillItem({
        bill_id,
        service_id,
        quantity,
        unit_price,
      });

      const billTotal = await recalculateBillTotal(bill_id);

      return res.status(201).json({
        message: "Bill item created successfully",
        bill_item: billItem,
        bill_total: billTotal,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on bill item" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating bill item:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getBillItemById(req, res) {
    try {
      const billItemId = parseIdOrRespond(req.params.id, res, "bill item ID");
      if (!billItemId) return;

      const billItem = await BillItemModel.findById(billItemId);
      if (!billItem) {
        return res.status(404).json({ message: "Bill item not found" });
      }
      const bill = await BillModel.findById(billItem.bill_id);
      if (!bill) {
        return res.status(404).json({ message: "Bill not found" });
      }
      if (!(await patientCanAccessBill(req, bill, res))) return;

      return res.status(200).json({ bill_item: billItem });
    } catch (error) {
      console.error("Error fetching bill item by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getBillItemsByBillId(req, res) {
    try {
      const billId = parseIdOrRespond(req.params.billId, res, "bill ID");
      if (!billId) return;

      const bill = await BillModel.findById(billId);
      if (!bill) {
        return res.status(404).json({ message: "Bill not found" });
      }
      if (!(await patientCanAccessBill(req, bill, res))) return;

      const items = await BillItemModel.findByBillId(billId);
      return res.status(200).json({ bill_items: items });
    } catch (error) {
      console.error("Error fetching bill items by bill ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateBillItem(req, res) {
    try {
      const billItemId = parseIdOrRespond(req.params.id, res, "bill item ID");
      if (!billItemId) return;

      const existing = await BillItemModel.findById(billItemId);
      if (!existing) {
        return res.status(404).json({ message: "Bill item not found" });
      }

      const updated = await BillItemModel.updateBillItem(billItemId, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Bill item not found" });
      }

      const billTotal = await recalculateBillTotal(updated.bill_id);

      return res.status(200).json({
        message: "Bill item updated successfully",
        bill_item: updated,
        bill_total: billTotal,
      });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating bill item:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async deleteBillItem(req, res) {
    try {
      const billItemId = parseIdOrRespond(req.params.id, res, "bill item ID");
      if (!billItemId) return;

      const existing = await BillItemModel.findById(billItemId);
      if (!existing) {
        return res.status(404).json({ message: "Bill item not found" });
      }

      const deleted = await BillItemModel.deleteBillItem(billItemId);
      if (!deleted) {
        return res.status(404).json({ message: "Bill item not found" });
      }

      const billTotal = await recalculateBillTotal(existing.bill_id);
      return res.status(200).json({
        message: "Bill item deleted successfully",
        bill_total: billTotal,
      });
    } catch (error) {
      console.error("Error deleting bill item:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
