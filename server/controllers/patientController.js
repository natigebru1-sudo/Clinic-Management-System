import { PatientModel } from "../models/patientModel.js";
import { DoctorModel } from "../models/doctorModel.js";
import { tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";

function sanitizePatient(row) {
  if (!row || typeof row !== "object") return null;
  return sanitizeUser(row);
}

function sanitizePatients(rows) {
  if (!Array.isArray(rows)) return [];
  return sanitizeUsers(rows);
}

export class PatientController {
  static async getAllPatients(req, res) {
    try {
      let patients;
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        patients = doctor ? await PatientModel.findByDoctorId(doctor.doctor_id) : [];
      } else {
        patients = await PatientModel.findAll();
      }
      return res.status(200).json({ patients: sanitizePatients(patients) });
    } catch (error) {
      console.error("Error fetching patients:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getPatientById(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const patient = await PatientModel.findById(id);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (
        req.user?.role === "patient" &&
        Number(patient.user_id) !== Number(req.user.user_id)
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        const assigned = doctor
          ? (await PatientModel.findByDoctorId(doctor.doctor_id)).some(
              (item) => Number(item.patient_id) === Number(patient.patient_id),
            )
          : false;
        if (!assigned) return res.status(403).json({ message: "Forbidden: patient is not assigned to this doctor" });
      }

      return res.status(200).json({ patient: sanitizePatient(patient) });
    } catch (error) {
      console.error("Error fetching patient by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getPatientByUserId(req, res) {
    try {
      const userId = tryParsePositiveInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      if (
        req.user?.role === "patient" &&
        Number(userId) !== Number(req.user.user_id)
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const patient = await PatientModel.findByUserId(userId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        const assigned = doctor
          ? (await PatientModel.findByDoctorId(doctor.doctor_id)).some(
              (item) => Number(item.patient_id) === Number(patient.patient_id),
            )
          : false;
        if (!assigned) return res.status(403).json({ message: "Forbidden: patient is not assigned to this doctor" });
      }

      return res.status(200).json({ patient: sanitizePatient(patient) });
    } catch (error) {
      console.error("Error fetching patient by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async searchPatients(req, res) {
    try {
      const doctor = req.user?.role === "doctor"
        ? await DoctorModel.findByUserId(req.user.user_id)
        : null;
      const restrictToDoctorPatients = async (patients) => {
        const rows = Array.isArray(patients) ? patients : patients ? [patients] : [];
        if (req.user?.role !== "doctor") return rows;
        if (!doctor) return [];
        const assignedIds = new Set(
          (await PatientModel.findByDoctorId(doctor.doctor_id)).map((item) => Number(item.patient_id)),
        );
        return rows.filter((patient) => assignedIds.has(Number(patient.patient_id)));
      };
      const { first_name, last_name, phone_number, demographic_region } =
        req.query;

      if (typeof phone_number === "string" && phone_number.trim()) {
        const patient = await PatientModel.findByPhoneNumber(
          phone_number.trim(),
        );
        const visiblePatients = await restrictToDoctorPatients(patient);
        return res
          .status(200)
          .json({ patients: sanitizePatients(visiblePatients) });
      }

      if (typeof demographic_region === "string" && demographic_region.trim()) {
        const patients = await PatientModel.findByDemographicRegion(
          demographic_region.trim(),
        );
        return res.status(200).json({ patients: sanitizePatients(await restrictToDoctorPatients(patients)) });
      }

      if (typeof first_name === "string" && first_name.trim()) {
        const patients = await PatientModel.findByFirstName(first_name.trim());
        return res.status(200).json({ patients: sanitizePatients(await restrictToDoctorPatients(patients)) });
      }

      if (typeof last_name === "string" && last_name.trim()) {
        const patients = await PatientModel.findByLastName(last_name.trim());
        return res.status(200).json({ patients: sanitizePatients(await restrictToDoctorPatients(patients)) });
      }

      const patients = await PatientModel.findAll();
      return res.status(200).json({ patients: sanitizePatients(await restrictToDoctorPatients(patients)) });
    } catch (error) {
      console.error("Error searching patients:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updatePatient(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const existing = await PatientModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (
        req.user?.role === "patient" &&
        Number(existing.user_id) !== Number(req.user.user_id)
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const {
        first_name,
        last_name,
        date_of_birth,
        phone_number,
        demographic_region,
      } = req.body;
      const fields = {};

      if (first_name !== undefined) fields.first_name = first_name;
      if (last_name !== undefined) fields.last_name = last_name;
      if (date_of_birth !== undefined) fields.date_of_birth = date_of_birth;
      if (phone_number !== undefined) fields.phone_number = phone_number;
      if (demographic_region !== undefined) {
        fields.demographic_region = demographic_region;
      }

      if (Object.keys(fields).length === 0) {
        return res.status(400).json({
          message:
            "At least one field (first_name, last_name, date_of_birth, phone_number, demographic_region) is required to update",
        });
      }

      const updated = await PatientModel.updatePatientFields(id, fields);
      if (!updated) {
        return res.status(404).json({ message: "Patient not found" });
      }

      return res.status(200).json({
        message: "Patient updated successfully",
        patient: sanitizePatient(updated),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Phone number already in use" });
      }
      if (
        error.message?.includes("Invalid") ||
        error.message?.includes("required") ||
        error.message?.includes("Date of birth")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating patient:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
