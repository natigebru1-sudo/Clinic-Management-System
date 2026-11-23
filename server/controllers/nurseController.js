import { NurseModel } from "../models/nurseModel.js";
import { UserModel } from "../models/userModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "nurse ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class NurseController {
  static async createNurse(req, res) {
    try {
      const { user_id, first_name, last_name, phone_number, availability } =
        req.body;

      const userId = parseIdOrRespond(user_id, res, "user_id");
      if (!userId) return;

      const linkedUser = await UserModel.findById(userId);
      if (!linkedUser) {
        return res.status(404).json({ message: "Referenced user not found" });
      }

      const existingNurse = await NurseModel.findByUserId(userId);
      if (existingNurse) {
        return res
          .status(409)
          .json({ message: "Nurse profile already exists for this user" });
      }

      const nurse = await NurseModel.createNurse(
        userId,
        first_name,
        last_name,
        phone_number,
        availability ?? "available",
      );

      return res.status(201).json({
        message: "Nurse profile created successfully",
        nurse,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Duplicate nurse record conflict" });
      }
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({ message: "Invalid user_id reference" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid availability_status")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating nurse:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getNurseById(req, res) {
    try {
      const nurseId = parseIdOrRespond(req.params.id, res, "nurse ID");
      if (!nurseId) return;

      const nurse = await NurseModel.findById(nurseId);
      if (!nurse) {
        return res.status(404).json({ message: "Nurse not found" });
      }

      return res.status(200).json({ nurse });
    } catch (error) {
      console.error("Error fetching nurse by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getNurseByUserId(req, res) {
    try {
      const userId = parseIdOrRespond(req.params.userId, res, "user ID");
      if (!userId) return;

      const nurse = await NurseModel.findByUserId(userId);
      if (!nurse) {
        return res.status(404).json({ message: "Nurse profile not found" });
      }

      return res.status(200).json({ nurse });
    } catch (error) {
      console.error("Error fetching nurse by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getNursesByAvailability(req, res) {
    try {
      const { availability } = req.query;
      const nurses = await NurseModel.findByAvailabilityStatus(availability);
      return res.status(200).json({ nurses });
    } catch (error) {
      if (error.message?.startsWith("Invalid availability_status")) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error fetching nurses by availability:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateNurse(req, res) {
    try {
      const nurseId = parseIdOrRespond(req.params.id, res, "nurse ID");
      if (!nurseId) return;

      const existing = await NurseModel.findById(nurseId);
      if (!existing) {
        return res.status(404).json({ message: "Nurse not found" });
      }

      const { first_name, last_name, phone_number, availability } = req.body;
      let updated = existing;

      if (first_name !== undefined) {
        updated = await NurseModel.updateFirstName(nurseId, first_name);
      }
      if (last_name !== undefined) {
        updated = await NurseModel.updateLastName(nurseId, last_name);
      }
      if (phone_number !== undefined) {
        updated = await NurseModel.updatePhoneNumber(nurseId, phone_number);
      }
      if (availability !== undefined) {
        updated = await NurseModel.updateAvailabilityStatus(
          nurseId,
          availability,
        );
      }

      if (!updated) {
        return res.status(404).json({ message: "Nurse not found" });
      }

      return res.status(200).json({
        message: "Nurse profile updated successfully",
        nurse: updated,
      });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid availability_status")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating nurse:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateNurseAvailability(req, res) {
    try {
      const nurseId = parseIdOrRespond(req.params.id, res, "nurse ID");
      if (!nurseId) return;

      const { availability } = req.body;
      const updated = await NurseModel.updateAvailabilityStatus(
        nurseId,
        availability,
      );
      if (!updated) {
        return res.status(404).json({ message: "Nurse not found" });
      }

      return res.status(200).json({
        message: "Nurse availability updated successfully",
        nurse: updated,
      });
    } catch (error) {
      if (error.message?.startsWith("Invalid availability_status")) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating nurse availability:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
