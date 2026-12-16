import { DoctorModel } from "../models/doctorModel.js";
import { tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";

function sanitizeDoctor(row) {
  if (!row || typeof row !== "object") return null;
  return sanitizeUser(row);
}

function sanitizeDoctors(rows) {
  if (!Array.isArray(rows)) return [];
  return sanitizeUsers(rows);
}

export class DoctorController {
  static async getAllDoctors(req, res) {
    try {
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        return res.status(200).json({ doctors: sanitizeDoctors(doctor ? [doctor] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const doctors = await DoctorModel.findAll();
      return res.status(200).json({ doctors: sanitizeDoctors(doctors) });
    } catch (error) {
      console.error("Error fetching doctors:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorById(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid doctor ID" });
      }

      const doctor = await DoctorModel.findById(id);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      if (req.user?.role !== "admin" && Number(doctor.user_id) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ doctor: sanitizeDoctor(doctor) });
    } catch (error) {
      console.error("Error fetching doctor by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorByUserId(req, res) {
    try {
      const userId = tryParsePositiveInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const doctor = await DoctorModel.findByUserId(userId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      if (req.user?.role !== "admin" && Number(userId) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ doctor: sanitizeDoctor(doctor) });
    } catch (error) {
      console.error("Error fetching doctor by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async searchDoctors(req, res) {
    try {
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        return res.status(200).json({ doctors: sanitizeDoctors(doctor ? [doctor] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const { first_name, last_name, phone_number, specialization } = req.query;

      if (typeof phone_number === "string" && phone_number.trim()) {
        const doctor = await DoctorModel.findByPhoneNumber(phone_number.trim());
        return res
          .status(200)
          .json({ doctors: doctor ? sanitizeDoctors([doctor]) : [] });
      }

      if (typeof specialization === "string" && specialization.trim()) {
        const doctors = await DoctorModel.findBySpecialization(
          specialization.trim(),
        );
        return res.status(200).json({ doctors: sanitizeDoctors(doctors) });
      }

      if (typeof first_name === "string" && first_name.trim()) {
        const doctors = await DoctorModel.findByFirstName(first_name.trim());
        return res.status(200).json({ doctors: sanitizeDoctors(doctors) });
      }

      if (typeof last_name === "string" && last_name.trim()) {
        const doctors = await DoctorModel.findByLastName(last_name.trim());
        return res.status(200).json({ doctors: sanitizeDoctors(doctors) });
      }

      const doctors = await DoctorModel.findAll();
      return res.status(200).json({ doctors: sanitizeDoctors(doctors) });
    } catch (error) {
      console.error("Error searching doctors:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateDoctor(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid doctor ID" });
      }

      const existing = await DoctorModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      if (
        req.user?.role === "doctor" &&
        Number(existing.user_id) !== Number(req.user.user_id)
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const { first_name, last_name, phone_number, specialization } = req.body;
      const fields = {};

      if (first_name !== undefined) fields.first_name = first_name;
      if (last_name !== undefined) fields.last_name = last_name;
      if (phone_number !== undefined) fields.phone_number = phone_number;
      if (specialization !== undefined) fields.specialization = specialization;

      if (Object.keys(fields).length === 0) {
        return res.status(400).json({
          message:
            "At least one field (first_name, last_name, phone_number, specialization) is required to update",
        });
      }

      const updated = await DoctorModel.updateFields(id, fields);
      if (!updated) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      return res.status(200).json({
        message: "Doctor updated successfully",
        doctor: sanitizeDoctor(updated),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Phone number already in use" });
      }
      console.error("Error updating doctor:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
