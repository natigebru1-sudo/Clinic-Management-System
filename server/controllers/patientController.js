import { PatientModel } from "../models/patientModel.js";
import { UserModel } from "../models/userModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "patient ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class PatientController {
  static async createPatient(req, res) {
    try {
      const {
        user_id,
        first_name,
        last_name,
        date_of_birth,
        phone_number,
        demographic_region,
      } = req.body;

      const userId = parseIdOrRespond(user_id, res, "user_id");
      if (!userId) return;

      const linkedUser = await UserModel.findById(userId);
      if (!linkedUser) {
        return res.status(404).json({ message: "Referenced user not found" });
      }

      const existingPatient = await PatientModel.findByUserId(userId);
      if (existingPatient) {
        return res
          .status(409)
          .json({ message: "Patient profile already exists for this user" });
      }

      const patient = await PatientModel.createPatient(
        userId,
        first_name,
        last_name,
        date_of_birth,
        phone_number ?? null,
        demographic_region,
      );

      return res.status(201).json({
        message: "Patient profile created successfully",
        patient,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Duplicate patient record conflict" });
      }
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({ message: "Invalid user_id reference" });
      }
      if (
        error.message?.includes("date of birth") ||
        error.message?.includes("Date of birth")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating patient:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getPatientById(req, res) {
    try {
      const patientId = parseIdOrRespond(req.params.id, res, "patient ID");
      if (!patientId) return;

      const patient = await PatientModel.findById(patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }

      return res.status(200).json({ patient });
    } catch (error) {
      console.error("Error fetching patient by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getPatientByUserId(req, res) {
    try {
      const userId = parseIdOrRespond(req.params.userId, res, "user ID");
      if (!userId) return;

      const patient = await PatientModel.findByUserId(userId);
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      return res.status(200).json({ patient });
    } catch (error) {
      console.error("Error fetching patient by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async searchPatients(req, res) {
    try {
      const { first_name, last_name, phone_number, demographic_region } =
        req.query;

      if (phone_number) {
        const patient = await PatientModel.findByPhoneNumber(phone_number);
        return res.status(200).json({ patients: patient ? [patient] : [] });
      }

      if (first_name) {
        const patients = await PatientModel.findByFirstName(first_name);
        return res.status(200).json({ patients });
      }

      if (last_name) {
        const patients = await PatientModel.findByLastName(last_name);
        return res.status(200).json({ patients });
      }

      if (demographic_region) {
        const patients =
          await PatientModel.findByDemographicRegion(demographic_region);
        return res.status(200).json({ patients });
      }

      return res.status(200).json({ patients: [] });
    } catch (error) {
      console.error("Error searching patients:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updatePatient(req, res) {
    try {
      const patientId = parseIdOrRespond(req.params.id, res, "patient ID");
      if (!patientId) return;

      const existing = await PatientModel.findById(patientId);
      if (!existing) {
        return res.status(404).json({ message: "Patient not found" });
      }

      const {
        first_name,
        last_name,
        phone_number,
        date_of_birth,
        demographic_region,
      } = req.body;

      let updated = existing;

      if (first_name !== undefined) {
        updated = await PatientModel.updateFirstName(patientId, first_name);
      }
      if (last_name !== undefined) {
        updated = await PatientModel.updateLastName(patientId, last_name);
      }
      if (phone_number !== undefined) {
        updated = await PatientModel.updatePhoneNumber(patientId, phone_number);
      }
      if (date_of_birth !== undefined) {
        updated = await PatientModel.updateDateOfBirth(
          patientId,
          date_of_birth,
        );
      }
      if (demographic_region !== undefined) {
        updated = await PatientModel.updateDemographicRegion(
          patientId,
          demographic_region,
        );
      }

      if (!updated) {
        return res.status(404).json({ message: "Patient not found" });
      }

      return res.status(200).json({
        message: "Patient profile updated successfully",
        patient: updated,
      });
    } catch (error) {
      if (
        error.message?.includes("date of birth") ||
        error.message?.includes("Date of birth")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating patient:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
