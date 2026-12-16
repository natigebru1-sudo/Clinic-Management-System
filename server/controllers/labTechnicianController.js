import { LabTechnicianModel } from "../models/labTechnicianModel.js";
import { tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";

export class LabTechnicianController {
  static async getAll(req, res) {
    try {
      if (req.user?.role === "lab_technician") {
        const technician = await LabTechnicianModel.findByUserId(req.user.user_id);
        return res.status(200).json({ technicians: sanitizeUsers(technician ? [technician] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const technicians = await LabTechnicianModel.findAll();
      return res.status(200).json({ technicians: sanitizeUsers(technicians) });
    } catch (error) {
      console.error("Error fetching lab technicians:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getById(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid lab technician ID" });
      }

      const tech = await LabTechnicianModel.findById(id);
      if (!tech) {
        return res.status(404).json({ message: "Lab technician not found" });
      }
      if (req.user?.role !== "admin" && Number(tech.user_id) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ technician: sanitizeUser(tech) });
    } catch (error) {
      console.error("Error fetching lab technician by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getByUserId(req, res) {
    try {
      const userId = tryParsePositiveInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const tech = await LabTechnicianModel.findByUserId(userId);
      if (!tech) {
        return res.status(404).json({ message: "Lab technician not found" });
      }
      if (req.user?.role !== "admin" && Number(userId) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ technician: sanitizeUser(tech) });
    } catch (error) {
      console.error("Error fetching lab technician by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async update(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid lab technician ID" });
      }

      const existing = await LabTechnicianModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Lab technician not found" });
      }

      const isAdmin = req.user?.role === "admin";
      const isSelf = req.user?.user_id === existing.user_id;
      if (!isAdmin && !isSelf) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const body = req.validated?.body || req.body;
      const fields = {};
      if (body.first_name !== undefined) fields.first_name = body.first_name;
      if (body.last_name !== undefined) fields.last_name = body.last_name;
      if (body.phone_number !== undefined)
        fields.phone_number = body.phone_number;
      if (body.specialization !== undefined)
        fields.specialization = body.specialization;
      if (body.availability_status !== undefined)
        fields.availability_status = body.availability_status;

      const updated = await LabTechnicianModel.updateFields(id, fields);
      return res.status(200).json({
        message: "Lab technician updated successfully",
        technician: sanitizeUser(updated),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Phone number already in use" });
      }
      console.error("Error updating lab technician:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
