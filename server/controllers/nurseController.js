import { NurseModel } from "../models/nurseModel.js";
import { tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";

function sanitizeNurse(row) {
  if (!row || typeof row !== "object") return null;
  return sanitizeUser(row);
}

function sanitizeNurses(rows) {
  if (!Array.isArray(rows)) return [];
  return sanitizeUsers(rows);
}

export class NurseController {
  static async getAllNurses(req, res) {
    try {
      if (req.user?.role === "nurse") {
        const nurse = await NurseModel.findByUserId(req.user.user_id);
        return res.status(200).json({ nurses: sanitizeNurses(nurse ? [nurse] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const nurses = await NurseModel.findAll();
      return res.status(200).json({ nurses: sanitizeNurses(nurses) });
    } catch (error) {
      console.error("Error fetching nurses:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getNurseById(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid nurse ID" });
      }

      const nurse = await NurseModel.findById(id);
      if (!nurse) {
        return res.status(404).json({ message: "Nurse not found" });
      }
      if (req.user?.role !== "admin" && Number(nurse.user_id) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ nurse: sanitizeNurse(nurse) });
    } catch (error) {
      console.error("Error fetching nurse by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getNurseByUserId(req, res) {
    try {
      const userId = tryParsePositiveInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const nurse = await NurseModel.findByUserId(userId);
      if (!nurse) {
        return res.status(404).json({ message: "Nurse not found" });
      }
      if (req.user?.role !== "admin" && Number(userId) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ nurse: sanitizeNurse(nurse) });
    } catch (error) {
      console.error("Error fetching nurse by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async searchNurses(req, res) {
    try {
      if (req.user?.role === "nurse") {
        const nurse = await NurseModel.findByUserId(req.user.user_id);
        return res.status(200).json({ nurses: sanitizeNurses(nurse ? [nurse] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const { first_name, last_name, phone_number, availability_status } =
        req.query;

      if (typeof phone_number === "string" && phone_number.trim()) {
        const nurse = await NurseModel.findByPhoneNumber(phone_number.trim());
        return res
          .status(200)
          .json({ nurses: nurse ? sanitizeNurses([nurse]) : [] });
      }

      if (
        typeof availability_status === "string" &&
        availability_status.trim()
      ) {
        const nurses = await NurseModel.findByAvailabilityStatus(
          availability_status.trim(),
        );
        return res.status(200).json({ nurses: sanitizeNurses(nurses) });
      }

      if (typeof first_name === "string" && first_name.trim()) {
        const nurses = await NurseModel.findByFirstName(first_name.trim());
        return res.status(200).json({ nurses: sanitizeNurses(nurses) });
      }

      if (typeof last_name === "string" && last_name.trim()) {
        const nurses = await NurseModel.findByLastName(last_name.trim());
        return res.status(200).json({ nurses: sanitizeNurses(nurses) });
      }

      const nurses = await NurseModel.findAll();
      return res.status(200).json({ nurses: sanitizeNurses(nurses) });
    } catch (error) {
      console.error("Error searching nurses:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateNurse(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid nurse ID" });
      }

      const existing = await NurseModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Nurse not found" });
      }
      if (
        req.user?.role === "nurse" &&
        Number(existing.user_id) !== Number(req.user.user_id)
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const { first_name, last_name, phone_number, availability_status } =
        req.body;
      const fields = {};

      if (first_name !== undefined) fields.first_name = first_name;
      if (last_name !== undefined) fields.last_name = last_name;
      if (phone_number !== undefined) fields.phone_number = phone_number;
      if (availability_status !== undefined) {
        fields.availability_status = availability_status;
      }

      if (Object.keys(fields).length === 0) {
        return res.status(400).json({
          message:
            "At least one field (first_name, last_name, phone_number, availability_status) is required to update",
        });
      }

      const updated = await NurseModel.updateFields(id, fields);
      if (!updated) {
        return res.status(404).json({ message: "Nurse not found" });
      }

      return res.status(200).json({
        message: "Nurse updated successfully",
        nurse: sanitizeNurse(updated),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Phone number already in use" });
      }
      console.error("Error updating nurse:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
