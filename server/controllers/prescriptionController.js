import { pool } from "../config/db.js";
import { PrescriptionModel } from "../models/prescriptionModel.js";
import { tryParsePositiveInt } from "../utils/parseID.js";

async function getPatientIdForUser(userId) {
  const [rows] = await pool.execute(
    "SELECT patient_id FROM patient WHERE user_id = ? LIMIT 1",
    [userId],
  );
  return rows[0]?.patient_id ?? null;
}

async function getDoctorIdForUser(userId) {
  const [rows] = await pool.execute(
    "SELECT doctor_id FROM doctor WHERE user_id = ? LIMIT 1",
    [userId],
  );
  return rows[0]?.doctor_id ?? null;
}

async function getPharmacistIdForUser(userId) {
  const [rows] = await pool.execute(
    "SELECT pharmacist_id FROM pharmacist WHERE user_id = ? LIMIT 1",
    [userId],
  );
  return rows[0]?.pharmacist_id ?? null;
}

export class PrescriptionController {
  static async create(req, res) {
    try {
      const body = req.validated?.body || req.body;
      let doctorId = body.doctor_id;

      if (req.user?.role === "doctor") {
        doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId) {
          return res.status(403).json({ message: "Doctor profile not found" });
        }
      }
      if (!doctorId) {
        return res.status(400).json({ message: "doctor_id is required" });
      }
      if (body.appointment_id !== undefined && body.appointment_id !== null) {
        const [appointments] = await pool.execute(
          "SELECT patient_id, doctor_id FROM appointment WHERE appointment_id = ? LIMIT 1",
          [body.appointment_id],
        );
        const appointment = appointments[0];
        if (!appointment) {
          return res.status(404).json({ message: "Referenced appointment not found" });
        }
        if (
          Number(appointment.patient_id) !== Number(body.patient_id) ||
          Number(appointment.doctor_id) !== Number(doctorId)
        ) {
          return res.status(400).json({
            message: "Appointment must belong to the selected patient and doctor",
          });
        }
      }

      const prescription = await PrescriptionModel.create({
        patient_id: body.patient_id,
        appointment_id: body.appointment_id ?? null,
        doctor_id: doctorId,
        pharmacist_id: body.pharmacist_id ?? null,
        medication_name: body.medication_name,
        dosage: body.dosage,
        instructions: body.instructions ?? null,
        status: body.status ?? "pending",
      });

      return res.status(201).json({
        message: "Prescription created successfully",
        prescription,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({
          message:
            "Referenced patient, appointment, doctor, or pharmacist does not exist",
        });
      }
      if (
        error.message?.includes("required") ||
        error.message?.includes("Valid")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating prescription:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getAll(req, res) {
    try {
      if (req.user?.role === "patient") {
        const patientId = await getPatientIdForUser(req.user.user_id);
        if (!patientId) {
          return res.status(200).json({ prescriptions: [] });
        }
        const prescriptions =
          await PrescriptionModel.findByPatientId(patientId);
        return res.status(200).json({ prescriptions });
      }

      if (req.user?.role === "pharmacist") {
        const pharmacistId = await getPharmacistIdForUser(req.user.user_id);
        if (!pharmacistId) return res.status(200).json({ prescriptions: [] });
        const prescriptions = await PrescriptionModel.findAll({ pharmacist_id: pharmacistId });
        return res.status(200).json({ prescriptions });
      }
      if (req.user?.role === "doctor") {
        const doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId) return res.status(200).json({ prescriptions: [] });
        const prescriptions = await PrescriptionModel.findAll({ doctor_id: doctorId });
        return res.status(200).json({ prescriptions });
      }

      const prescriptions = await PrescriptionModel.findAll();
      return res.status(200).json({ prescriptions });
    } catch (error) {
      console.error("Error fetching prescriptions:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getById(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid prescription ID" });
      }

      const prescription = await PrescriptionModel.findById(id);
      if (!prescription) {
        return res.status(404).json({ message: "Prescription not found" });
      }

      if (req.user?.role === "patient") {
        const patientId = await getPatientIdForUser(req.user.user_id);
        if (prescription.patient_id !== patientId) {
          return res.status(403).json({ message: "Forbidden" });
        }
      }
      if (req.user?.role === "pharmacist") {
        const pharmacistId = await getPharmacistIdForUser(req.user.user_id);
        if (!pharmacistId || Number(prescription.pharmacist_id) !== Number(pharmacistId)) {
          return res.status(403).json({ message: "Forbidden: prescription is not assigned to this pharmacist" });
        }
      }
      if (req.user?.role === "doctor") {
        const doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId || Number(prescription.doctor_id) !== Number(doctorId)) {
          return res.status(403).json({ message: "Forbidden: prescription is not assigned to this doctor" });
        }
      }

      return res.status(200).json({ prescription });
    } catch (error) {
      console.error("Error fetching prescription:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async update(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid prescription ID" });
      }

      const existing = await PrescriptionModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Prescription not found" });
      }

      const body = req.validated?.body || req.body;
      let pharmacistId = body.pharmacist_id;

      if (req.user?.role === "pharmacist") {
        pharmacistId = await getPharmacistIdForUser(req.user.user_id);
        if (!pharmacistId) {
          return res.status(403).json({ message: "Pharmacist profile not found" });
        }
        if (Number(existing.pharmacist_id) !== Number(pharmacistId)) {
          return res.status(403).json({ message: "Forbidden: prescription is not assigned to this pharmacist" });
        }
        if (body.pharmacist_id !== undefined && Number(body.pharmacist_id) !== Number(pharmacistId)) {
          return res.status(403).json({ message: "Pharmacists cannot reassign prescriptions" });
        }
        pharmacistId = existing.pharmacist_id;
      }
      if (req.user?.role === "doctor") {
        const doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId || Number(existing.doctor_id) !== Number(doctorId)) {
          return res.status(403).json({ message: "Forbidden: prescription is not assigned to this doctor" });
        }
      }

      const updated = await PrescriptionModel.update(id, {
        pharmacist_id: pharmacistId,
        medication_name: body.medication_name,
        dosage: body.dosage,
        instructions: body.instructions,
        status: body.status,
      });

      return res.status(200).json({
        message: "Prescription updated successfully",
        prescription: updated,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Referenced pharmacist does not exist" });
      }
      if (
        error.message?.includes("Invalid status transition") ||
        error.message?.includes("required") ||
        error.message?.includes("Valid")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating prescription:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
