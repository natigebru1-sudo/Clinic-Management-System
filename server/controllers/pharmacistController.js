import { PharmacistModel } from "../models/pharmacistModel.js";
import { tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";

export class PharmacistController {
  static async getAll(req, res) {
    try {
      if (req.user?.role === "pharmacist") {
        const pharmacist = await PharmacistModel.findByUserId(req.user.user_id);
        return res.status(200).json({ pharmacists: sanitizeUsers(pharmacist ? [pharmacist] : []) });
      }
      if (req.user?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
      const pharmacists = await PharmacistModel.findAll();
      return res.status(200).json({ pharmacists: sanitizeUsers(pharmacists) });
    } catch (error) {
      console.error("Error fetching pharmacists:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getById(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid pharmacist ID" });
      }

      const pharmacist = await PharmacistModel.findById(id);
      if (!pharmacist) {
        return res.status(404).json({ message: "Pharmacist not found" });
      }
      if (req.user?.role !== "admin" && Number(pharmacist.user_id) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ pharmacist: sanitizeUser(pharmacist) });
    } catch (error) {
      console.error("Error fetching pharmacist by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getByUserId(req, res) {
    try {
      const userId = tryParsePositiveInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const pharmacist = await PharmacistModel.findByUserId(userId);
      if (!pharmacist) {
        return res.status(404).json({ message: "Pharmacist not found" });
      }
      if (req.user?.role !== "admin" && Number(userId) !== Number(req.user?.user_id)) {
        return res.status(403).json({ message: "Forbidden: staff may only view their own profile" });
      }

      return res.status(200).json({ pharmacist: sanitizeUser(pharmacist) });
    } catch (error) {
      console.error("Error fetching pharmacist by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async update(req, res) {
    try {
      const id = tryParsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid pharmacist ID" });
      }

      const existing = await PharmacistModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Pharmacist not found" });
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
      if (body.licence_number !== undefined)
        fields.licence_number = body.licence_number;

      const updated = await PharmacistModel.updateFields(id, fields);
      return res.status(200).json({
        message: "Pharmacist updated successfully",
        pharmacist: sanitizeUser(updated),
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Licence number or phone already in use" });
      }
      console.error("Error updating pharmacist:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
