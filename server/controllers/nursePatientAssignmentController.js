import { pool } from "../config/db.js";
import { DoctorModel } from "../models/doctorModel.js";
import { NurseModel } from "../models/nurseModel.js";
import { NursePatientAssignmentModel } from "../models/nursePatientAssignmentModel.js";

const REFERENCE_TABLES = {
  patient_id: ["patient", "patient_id", "patient"],
  doctor_id: ["doctor", "doctor_id", "doctor"],
  nurse_id: ["nurse", "nurse_id", "nurse"],
  appointment_id: ["appointment", "appointment_id", "appointment"],
  prescription_id: ["prescription", "prescription_id", "prescription"],
};

async function validateReferences(fields) {
  for (const [field, [table, column, label]] of Object.entries(REFERENCE_TABLES)) {
    const id = fields[field];
    if (id === undefined || id === null) continue;
    const [rows] = await pool.execute(
      `SELECT ${column} FROM ${table} WHERE ${column} = ? LIMIT 1`,
      [id],
    );
    if (!rows.length) {
      return { status: 404, message: `Referenced ${label} was not found` };
    }
  }
  return null;
}

function sendDatabaseError(res, error) {
  if (error.code === "ER_NO_REFERENCED_ROW_2" || error.code === "ER_NO_REFERENCED_ROW") {
    return res.status(404).json({ message: "A referenced patient, doctor, nurse, appointment, or prescription was not found" });
  }
  if (error.code === "ER_DUP_ENTRY" || error.code === "ER_ROW_IS_REFERENCED_2") {
    return res.status(409).json({ message: "The nurse-patient assignment conflicts with an existing record" });
  }
  if (error.message?.includes("Valid ") || error.message?.includes("Invalid status") || error.message?.includes("must be")) {
    return res.status(400).json({ message: error.message });
  }
  console.error("Nurse-patient assignment error:", error);
  return res.status(500).json({ message: "Internal server error" });
}

async function loadAndAuthorize(assignmentId, req, res) {
  const assignment = await NursePatientAssignmentModel.findById(assignmentId);
  if (!assignment) {
    res.status(404).json({ message: "Nurse-patient assignment not found" });
    return null;
  }

  if (req.user?.role === "nurse") {
    const nurse = await NurseModel.findByUserId(req.user.user_id);
    if (!nurse || Number(assignment.nurse_id) !== Number(nurse.nurse_id)) {
      res.status(403).json({ message: "Forbidden: assignment is not assigned to this nurse" });
      return null;
    }
  }
  if (req.user?.role === "doctor") {
    const doctor = await DoctorModel.findByUserId(req.user.user_id);
    if (!doctor || Number(assignment.doctor_id) !== Number(doctor.doctor_id)) {
      res.status(403).json({ message: "Forbidden: assignment is not assigned to this doctor" });
      return null;
    }
  }
  return assignment;
}

export class NursePatientAssignmentController {
  static async create(req, res) {
    try {
      const fields = { ...(req.validated?.body || req.body) };
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor) return res.status(403).json({ message: "Doctor profile not found" });
        if (fields.doctor_id != null && Number(fields.doctor_id) !== Number(doctor.doctor_id)) {
          return res.status(403).json({ message: "Doctors can only create assignments under their own profile" });
        }
        fields.doctor_id = doctor.doctor_id;
      }

      const invalidReference = await validateReferences(fields);
      if (invalidReference) return res.status(invalidReference.status).json({ message: invalidReference.message });

      const assignment = await NursePatientAssignmentModel.create(fields);
      return res.status(201).json({ message: "Nurse-patient assignment created successfully", assignment });
    } catch (error) {
      return sendDatabaseError(res, error);
    }
  }

  static async getAll(req, res) {
    try {
      const filters = { ...(req.validated?.query || req.query) };
      if (req.user?.role === "nurse") {
        const nurse = await NurseModel.findByUserId(req.user.user_id);
        if (!nurse) return res.status(200).json({ assignments: [] });
        filters.nurse_id = nurse.nurse_id;
      }
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor) return res.status(200).json({ assignments: [] });
        filters.doctor_id = doctor.doctor_id;
      }
      const assignments = await NursePatientAssignmentModel.findAll(filters);
      return res.status(200).json({ assignments });
    } catch (error) {
      return sendDatabaseError(res, error);
    }
  }

  static async getById(req, res) {
    try {
      const assignment = await loadAndAuthorize(req.params.id, req, res);
      if (!assignment) return;
      return res.status(200).json({ assignment });
    } catch (error) {
      return sendDatabaseError(res, error);
    }
  }

  static async update(req, res) {
    try {
      const current = await loadAndAuthorize(req.params.id, req, res);
      if (!current) return;
      const fields = { ...(req.validated?.body || req.body) };

      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor) return res.status(403).json({ message: "Doctor profile not found" });
        if (fields.doctor_id !== undefined && Number(fields.doctor_id) !== Number(doctor.doctor_id)) {
          return res.status(403).json({ message: "Doctors can only keep assignments under their own profile" });
        }
      }

      const invalidReference = await validateReferences(fields);
      if (invalidReference) return res.status(invalidReference.status).json({ message: invalidReference.message });

      const assignment = await NursePatientAssignmentModel.update(req.params.id, fields);
      if (!assignment) return res.status(404).json({ message: "Nurse-patient assignment not found" });
      return res.status(200).json({ message: "Nurse-patient assignment updated successfully", assignment });
    } catch (error) {
      return sendDatabaseError(res, error);
    }
  }

  static async updateStatus(req, res) {
    try {
      const current = await loadAndAuthorize(req.params.id, req, res);
      if (!current) return;
      const fields = req.validated?.body || req.body;
      const assignment = await NursePatientAssignmentModel.update(req.params.id, fields);
      if (!assignment) return res.status(404).json({ message: "Nurse-patient assignment not found" });
      return res.status(200).json({ message: "Nurse-patient assignment status updated successfully", assignment });
    } catch (error) {
      return sendDatabaseError(res, error);
    }
  }

  static async delete(req, res) {
    try {
      const current = await loadAndAuthorize(req.params.id, req, res);
      if (!current) return;
      const deleted = await NursePatientAssignmentModel.delete(req.params.id);
      if (!deleted) return res.status(404).json({ message: "Nurse-patient assignment not found" });
      return res.status(200).json({ message: "Nurse-patient assignment deleted successfully" });
    } catch (error) {
      return sendDatabaseError(res, error);
    }
  }
}
