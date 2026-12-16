import { BillModel } from "../models/billModel.js";
import { PatientModel } from "../models/patientModel.js";
import { AppointmentModel } from "../models/appointmentModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "bill ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

async function resolveOwnPatientId(req, res) {
  const patient = await PatientModel.findByUserId(req.user.user_id);
  if (!patient) {
    res.status(404).json({ message: "Patient profile not found" });
    return null;
  }
  return patient.patient_id;
}

export class BillController {
  static async createBill(req, res) {
    try {
      const {
        patient_id,
        appointment_id,
        date: billDate,
        total_amount,
        status,
        payment_method,
      } = req.body;

      const patient = await PatientModel.findById(patient_id);
      if (!patient) {
        return res
          .status(404)
          .json({ message: "Referenced patient not found" });
      }

      if (appointment_id !== undefined && appointment_id !== null) {
        const appointment = await AppointmentModel.findById(appointment_id);
        if (!appointment) {
          return res
            .status(404)
            .json({ message: "Referenced appointment not found" });
        }
        if (Number(appointment.patient_id) !== Number(patient_id)) {
          return res.status(400).json({
            message: "Appointment must belong to the billed patient",
          });
        }
      }

      const bill = await BillModel.createBill({
        patient_id,
        appointment_id,
        bill_date: billDate,
        total_amount,
        status,
        payment_method,
      });

      return res.status(201).json({
        message: "Bill created successfully",
        bill,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on bill" });
      }
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Duplicate bill conflict" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("date") ||
        error.message?.includes("payment_method")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating bill:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getBillById(req, res) {
    try {
      const billId = parseIdOrRespond(req.params.id, res, "bill ID");
      if (!billId) return;

      const bill = await BillModel.findById(billId);
      if (!bill) {
        return res.status(404).json({ message: "Bill not found" });
      }
      if (req.user?.role === "patient") {
        const patientId = await resolveOwnPatientId(req, res);
        if (patientId === null) return;
        if (Number(bill.patient_id) !== Number(patientId)) {
          return res.status(403).json({ message: "Forbidden" });
        }
      }

      return res.status(200).json({ bill });
    } catch (error) {
      console.error("Error fetching bill by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async filterBills(req, res) {
    try {
      let { patient_id, appointment_id, status, payment_method, date } =
        req.query;
      if (req.user?.role === "patient") {
        patient_id = await resolveOwnPatientId(req, res);
        if (patient_id === null) return;
      }

      const bills = await BillModel.findByFilters({
        patient_id,
        appointment_id,
        status,
        payment_method,
        date,
      });

      return res.status(200).json({ bills });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("payment_method")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error filtering bills:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateBillPayment(req, res) {
    try {
      const billId = parseIdOrRespond(req.params.id, res, "bill ID");
      if (!billId) return;

      const { status, payment_method } = req.body;

      const updated = await BillModel.updatePayment(billId, {
        status,
        payment_method,
      });
      if (!updated) {
        return res.status(404).json({ message: "Bill not found" });
      }

      return res.status(200).json({
        message: "Bill payment updated successfully",
        bill: updated,
      });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating bill payment:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
