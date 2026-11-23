import { ReceptionistModel } from "../models/receptionistModel.js";
import { UserModel } from "../models/userModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "receptionist ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class ReceptionistController {
  static async createReceptionist(req, res) {
    try {
      const { user_id, first_name, last_name, phone_number } = req.body;

      const userId = parseIdOrRespond(user_id, res, "user_id");
      if (!userId) return;

      const linkedUser = await UserModel.findById(userId);
      if (!linkedUser) {
        return res.status(404).json({ message: "Referenced user not found" });
      }

      const existingReceptionist = await ReceptionistModel.findByUserId(userId);
      if (existingReceptionist) {
        return res.status(409).json({
          message: "Receptionist profile already exists for this user",
        });
      }

      const receptionist = await ReceptionistModel.createReceptionist(
        userId,
        first_name,
        last_name,
        phone_number,
      );

      return res.status(201).json({
        message: "Receptionist profile created successfully",
        receptionist,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Duplicate receptionist record conflict" });
      }
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({ message: "Invalid user_id reference" });
      }
      if (error.message?.startsWith("Valid ")) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating receptionist:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getReceptionistById(req, res) {
    try {
      const receptionistId = parseIdOrRespond(
        req.params.id,
        res,
        "receptionist ID",
      );
      if (!receptionistId) return;

      const receptionist = await ReceptionistModel.findById(receptionistId);
      if (!receptionist) {
        return res.status(404).json({ message: "Receptionist not found" });
      }

      return res.status(200).json({ receptionist });
    } catch (error) {
      console.error("Error fetching receptionist by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getReceptionistByUserId(req, res) {
    try {
      const userId = parseIdOrRespond(req.params.userId, res, "user ID");
      if (!userId) return;

      const receptionist = await ReceptionistModel.findByUserId(userId);
      if (!receptionist) {
        return res
          .status(404)
          .json({ message: "Receptionist profile not found" });
      }

      return res.status(200).json({ receptionist });
    } catch (error) {
      console.error("Error fetching receptionist by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateReceptionist(req, res) {
    try {
      const receptionistId = parseIdOrRespond(
        req.params.id,
        res,
        "receptionist ID",
      );
      if (!receptionistId) return;

      const existing = await ReceptionistModel.findById(receptionistId);
      if (!existing) {
        return res.status(404).json({ message: "Receptionist not found" });
      }

      const { first_name, last_name, phone_number } = req.body;
      let updated = existing;

      if (first_name !== undefined) {
        updated = await ReceptionistModel.updateFirstName(
          receptionistId,
          first_name,
        );
      }
      if (last_name !== undefined) {
        updated = await ReceptionistModel.updateLastName(
          receptionistId,
          last_name,
        );
      }
      if (phone_number !== undefined) {
        updated = await ReceptionistModel.updatePhoneNumber(
          receptionistId,
          phone_number,
        );
      }

      if (!updated) {
        return res.status(404).json({ message: "Receptionist not found" });
      }

      return res.status(200).json({
        message: "Receptionist profile updated successfully",
        receptionist: updated,
      });
    } catch (error) {
      if (error.message?.startsWith("Valid ")) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating receptionist:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
