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

async function resolveOwnPatientId(req, res) {
  const patient = await PatientModel.findByUserId(req.user.user_id);
  if (!patient) {
    res.status(404).json({ message: "Patient profile not found" });
    return null;
  }
  return patient.patient_id;
}

export class MedicalController {
  static async createMedicalRecord(req, res) {
    try {
      let {
        patient_id,
        doctor_id,
        appointment_id,
        visit_date,
        diagnosis,
        treatment,
      } = req.body;

      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor) {
          return res.status(403).json({ message: "Doctor profile not found" });
        }
        doctor_id = doctor.doctor_id;
      }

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
        if (
          Number(appointment.patient_id) !== Number(patient_id) ||
          Number(appointment.doctor_id) !== Number(doctor_id)
        ) {
          return res.status(400).json({
            message: "Appointment must belong to the selected patient and doctor",
          });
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
      if (req.user?.role === "patient") {
        const patientId = await resolveOwnPatientId(req, res);
        if (patientId === null) return;
        if (Number(record.patient_id) !== Number(patientId)) {
          return res.status(403).json({ message: "Forbidden" });
        }
      }
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor || Number(record.doctor_id) !== Number(doctor.doctor_id)) {
          return res.status(403).json({ message: "Forbidden: record is not assigned to this doctor" });
        }
      }

      return res.status(200).json({ medical_record: record });
    } catch (error) {
      console.error("Error fetching medical record by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async filterMedicalRecords(req, res) {
    try {
      let { patient_id, doctor_id, appointment_id, visit_date } = req.query;
      if (req.user?.role === "patient") {
        patient_id = await resolveOwnPatientId(req, res);
        if (patient_id === null) return;
      }
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor) return res.status(403).json({ message: "Doctor profile not found" });
        doctor_id = doctor.doctor_id;
      }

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
        const existing = await MedicalRecordModel.findById(recordId);
        if (!existing) {
          return res.status(404).json({ message: "Medical record not found" });
        }
        if (
          Number(appointment.patient_id) !== Number(existing.patient_id) ||
          Number(appointment.doctor_id) !== Number(existing.doctor_id)
        ) {
          return res.status(400).json({
            message: "Appointment must belong to the record's patient and doctor",
          });
        }
      }

      if (req.user?.role === "doctor") {
        const existing = await MedicalRecordModel.findById(recordId);
        if (!existing) {
          return res.status(404).json({ message: "Medical record not found" });
        }
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor || Number(existing.doctor_id) !== Number(doctor.doctor_id)) {
          return res.status(403).json({ message: "Forbidden" });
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
