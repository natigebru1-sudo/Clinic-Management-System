import { PrescriptionModel } from "../models/prescriptionModel.js";
import { PatientModel } from "../models/patientModel.js";
import { DoctorModel } from "../models/doctorModel.js";
import { AppointmentModel } from "../models/appointmentModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "prescription ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class PrescriptionController {
  static async createPrescription(req, res) {
    try {
      const {
        patient_id,
        doctor_id,
        appointment_id,
        medication,
        dosage,
        instructions,
      } = req.body;

      const patient = await PatientModel.findById(patient_id);
      if (!patient) {
        return res
          .status(404)
          .json({ message: "Referenced patient not found" });
      }

      const doctor = await DoctorModel.findById(doctor_id);
      if (!doctor) {
        return res.status(404).json({ message: "Referenced doctor not found" });
      }

      if (appointment_id !== undefined && appointment_id !== null) {
        const appointment = await AppointmentModel.findById(appointment_id);
        if (!appointment) {
          return res
            .status(404)
            .json({ message: "Referenced appointment not found" });
        }
      }

      const prescription = await PrescriptionModel.createPrescription({
        patient_id,
        doctor_id,
        appointment_id,
        medication,
        dosage,
        instructions,
      });

      return res.status(201).json({
        message: "Prescription created successfully",
        prescription,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on prescription" });
      }
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Duplicate prescription record conflict" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating prescription:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getPrescriptionById(req, res) {
    try {
      const prescriptionId = parseIdOrRespond(
        req.params.id,
        res,
        "prescription ID",
      );
      if (!prescriptionId) return;

      const prescription = await PrescriptionModel.findById(prescriptionId);
      if (!prescription) {
        return res.status(404).json({ message: "Prescription not found" });
      }

      return res.status(200).json({ prescription });
    } catch (error) {
      console.error("Error fetching prescription by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async filterPrescriptions(req, res) {
    try {
      const { patient_id, doctor_id, appointment_id } = req.query;

      const prescriptions = await PrescriptionModel.findByFilters({
        patient_id,
        doctor_id,
        appointment_id,
      });

      return res.status(200).json({ prescriptions });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error filtering prescriptions:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updatePrescription(req, res) {
    try {
      const prescriptionId = parseIdOrRespond(
        req.params.id,
        res,
        "prescription ID",
      );
      if (!prescriptionId) return;

      if (
        req.body.appointment_id !== undefined &&
        req.body.appointment_id !== null
      ) {
        const appointment = await AppointmentModel.findById(
          req.body.appointment_id,
        );
        if (!appointment) {
          return res
            .status(404)
            .json({ message: "Referenced appointment not found" });
        }
      }

      const updated = await PrescriptionModel.updatePrescription(
        prescriptionId,
        req.body,
      );
      if (!updated) {
        return res.status(404).json({ message: "Prescription not found" });
      }

      return res.status(200).json({
        message: "Prescription updated successfully",
        prescription: updated,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on prescription" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating prescription:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
