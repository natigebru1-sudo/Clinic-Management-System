import { MedicalRecordModel } from "../models/medicalRecordModel.js";
import { PatientModel } from "../models/patientModel.js";
import { DoctorModel } from "../models/doctorModel.js";
import { AppointmentModel } from "../models/appointmentModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "record ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class MedicalController {
  static async createMedicalRecord(req, res) {
    try {
      const {
        patient_id,
        doctor_id,
        appointment_id,
        visit_date,
        diagnosis,
        treatment,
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

      const record = await MedicalRecordModel.createMedicalRecord({
        patient_id,
        doctor_id,
        appointment_id,
        visit_date,
        diagnosis,
        treatment,
      });

      return res.status(201).json({
        message: "Medical record created successfully",
        medical_record: record,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on medical record" });
      }
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Duplicate medical record conflict" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("visit_date")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating medical record:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getMedicalRecordById(req, res) {
    try {
      const recordId = parseIdOrRespond(req.params.id, res, "record ID");
      if (!recordId) return;

      const record = await MedicalRecordModel.findById(recordId);
      if (!record) {
        return res.status(404).json({ message: "Medical record not found" });
      }

      return res.status(200).json({ medical_record: record });
    } catch (error) {
      console.error("Error fetching medical record by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async filterMedicalRecords(req, res) {
    try {
      const { patient_id, doctor_id, appointment_id, visit_date } = req.query;

      const records = await MedicalRecordModel.findByFilters({
        patient_id,
        doctor_id,
        appointment_id,
        visit_date,
      });

      return res.status(200).json({ medical_records: records });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("visit_date")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error filtering medical records:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateMedicalRecord(req, res) {
    try {
      const recordId = parseIdOrRespond(req.params.id, res, "record ID");
      if (!recordId) return;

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

      const updated = await MedicalRecordModel.updateMedicalRecord(
        recordId,
        req.body,
      );
      if (!updated) {
        return res.status(404).json({ message: "Medical record not found" });
      }

      return res.status(200).json({
        message: "Medical record updated successfully",
        medical_record: updated,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on medical record" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("visit_date")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating medical record:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
