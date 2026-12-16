import { ReceptionistModel } from "../models/receptionistModel.js";
import { tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";

function sanitizeReceptionist(row) {
  if (!row || typeof row !== "object") return null;
  return sanitizeUser(row);
}

function sanitizeReceptionists(rows) {
  if (!Array.isArray(rows)) return [];
  return sanitizeUsers(rows);
}

export class ReceptionistController {
  static async getAllReceptionists(req, res) {
    try {
      if (req.user?.role === "receptionist") {
        const receptionist = await ReceptionistModel.findByUserId(req.user.user_id);
        return res.status(200).json({ receptionists: sanitizeReceptionists(receptionist ? [receptionist] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const receptionists = await ReceptionistModel.findAll();
      return res
        .status(200)
        .json({ receptionists: sanitizeReceptionists(receptionists) });
    } catch (error) {
      console.error("Error fetching receptionists:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getReceptionistById(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid receptionist ID" });
      }

      const receptionist = await ReceptionistModel.findById(id);
      if (!receptionist) {
        return res.status(404).json({ message: "Receptionist not found" });
      }
      if (req.user?.role !== "admin" && Number(receptionist.user_id) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res
        .status(200)
        .json({ receptionist: sanitizeReceptionist(receptionist) });
    } catch (error) {
      console.error("Error fetching receptionist by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getReceptionistByUserId(req, res) {
    try {
      const userId = tryParsePositiveInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const receptionist = await ReceptionistModel.findByUserId(userId);
      if (!receptionist) {
        return res.status(404).json({ message: "Receptionist not found" });
      }
      if (req.user?.role !== "admin" && Number(userId) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res
        .status(200)
        .json({ receptionist: sanitizeReceptionist(receptionist) });
    } catch (error) {
      console.error("Error fetching receptionist by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async searchReceptionists(req, res) {
    try {
      if (req.user?.role === "receptionist") {
        const receptionist = await ReceptionistModel.findByUserId(req.user.user_id);
        return res.status(200).json({ receptionists: sanitizeReceptionists(receptionist ? [receptionist] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const { first_name, last_name, phone_number } = req.query;

      if (typeof phone_number === "string" && phone_number.trim()) {
        const receptionist = await ReceptionistModel.findByPhoneNumber(
          phone_number.trim(),
        );
        return res.status(200).json({
          receptionists: receptionist
            ? sanitizeReceptionists([receptionist])
            : [],
        });
      }

      if (typeof first_name === "string" && first_name.trim()) {
        const receptionists = await ReceptionistModel.findByFirstName(
          first_name.trim(),
        );
        return res
          .status(200)
          .json({ receptionists: sanitizeReceptionists(receptionists) });
      }

      if (typeof last_name === "string" && last_name.trim()) {
        const receptionists = await ReceptionistModel.findByLastName(
          last_name.trim(),
        );
        return res
          .status(200)
          .json({ receptionists: sanitizeReceptionists(receptionists) });
      }

      const receptionists = await ReceptionistModel.findAll();
      return res
        .status(200)
        .json({ receptionists: sanitizeReceptionists(receptionists) });
    } catch (error) {
      console.error("Error searching receptionists:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateReceptionist(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid receptionist ID" });
      }

      const existing = await ReceptionistModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Receptionist not found" });
      }
      if (
        req.user?.role === "receptionist" &&
        Number(existing.user_id) !== Number(req.user.user_id)
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const { first_name, last_name, phone_number } = req.body;
      const fields = {};

      if (first_name !== undefined) fields.first_name = first_name;
      if (last_name !== undefined) fields.last_name = last_name;
      if (phone_number !== undefined) fields.phone_number = phone_number;

      if (Object.keys(fields).length === 0) {
        return res.status(400).json({
          message:
            "At least one field (first_name, last_name, phone_number) is required to update",
        });
      }

      const updated = await ReceptionistModel.updateFields(id, fields);
      if (!updated) {
        return res.status(404).json({ message: "Receptionist not found" });
      }

      return res.status(200).json({
        message: "Receptionist updated successfully",
        receptionist: sanitizeReceptionist(updated),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Phone number already in use" });
      }
      console.error("Error updating receptionist:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
