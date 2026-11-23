import { DoctorModel } from "../models/doctorModel.js";
import { UserModel } from "../models/userModel.js";
import { parsePositiveInt } from "../utils/parseID.js";
const parseIdOrRespond = (rawId, res, fieldName = "doctor ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class DoctorController {
  static async createDoctor(req, res) {
    try {
      const { user_id, first_name, last_name, phone_number, specialization } =
        req.body;

      const userId = parseIdOrRespond(user_id, res, "user_id");
      if (!userId) return;

      if (
        typeof first_name !== "string" ||
        !first_name.trim() ||
        typeof last_name !== "string" ||
        !last_name.trim() ||
        typeof specialization !== "string" ||
        !specialization.trim()
      ) {
        return res.status(400).json({
          message: "First name, last name, and specialization are required",
        });
      }

      const linkedUser = await UserModel.findById(userId);
      if (!linkedUser) {
        return res.status(404).json({ message: "Referenced user not found" });
      }

      const existingDoctor = await DoctorModel.findByUserId(userId);
      if (existingDoctor) {
        return res
          .status(409)
          .json({ message: "Doctor profile already exists for this user" });
      }

      const doctor = await DoctorModel.createDoctor(
        userId,
        first_name,
        last_name,
        phone_number ?? null,
        specialization,
      );

      return res.status(201).json({
        message: "Doctor profile created successfully",
        doctor,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Duplicate doctor record conflict" });
      }
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({ message: "Invalid user_id reference" });
      }
      console.error("Error creating doctor:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorById(req, res) {
    try {
      const doctorId = parseIdOrRespond(req.params.id, res, "doctor ID");
      if (!doctorId) return;

      const doctor = await DoctorModel.findById(doctorId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      return res.status(200).json({ doctor });
    } catch (error) {
      console.error("Error fetching doctor by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorByUserId(req, res) {
    try {
      const userId = parseIdOrRespond(req.params.userId, res, "user ID");
      if (!userId) return;

      const doctor = await DoctorModel.findByUserId(userId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor profile not found" });
      }

      return res.status(200).json({ doctor });
    } catch (error) {
      console.error("Error fetching doctor by user ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorsByFirstName(req, res) {
    try {
      const { first_name } = req.query;
      if (typeof first_name !== "string" || !first_name.trim()) {
        return res.status(400).json({ message: "first_name is required" });
      }

      const doctors = await DoctorModel.findByFirstName(first_name);
      return res.status(200).json({ doctors });
    } catch (error) {
      console.error("Error searching doctors by first name:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorsByLastName(req, res) {
    try {
      const { last_name } = req.query;
      if (typeof last_name !== "string" || !last_name.trim()) {
        return res.status(400).json({ message: "last_name is required" });
      }

      const doctors = await DoctorModel.findByLastName(last_name);
      return res.status(200).json({ doctors });
    } catch (error) {
      console.error("Error searching doctors by last name:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorsBySpecialization(req, res) {
    try {
      const { specialization } = req.query;
      if (typeof specialization !== "string" || !specialization.trim()) {
        return res.status(400).json({ message: "specialization is required" });
      }

      const doctors = await DoctorModel.findBySpecialization(specialization);
      return res.status(200).json({ doctors });
    } catch (error) {
      console.error("Error searching doctors by specialization:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getDoctorByPhoneNumber(req, res) {
    try {
      const { phone_number } = req.query;
      if (typeof phone_number !== "string" || !phone_number.trim()) {
        return res.status(400).json({ message: "phone_number is required" });
      }

      const doctor = await DoctorModel.findByPhoneNumber(phone_number);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      return res.status(200).json({ doctor });
    } catch (error) {
      console.error("Error fetching doctor by phone number:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateFirstName(req, res) {
    try {
      const doctorId = parseIdOrRespond(req.params.id, res, "doctor ID");
      if (!doctorId) return;

      const { first_name } = req.body;
      if (typeof first_name !== "string" || !first_name.trim()) {
        return res.status(400).json({ message: "first_name is required" });
      }

      const updated = await DoctorModel.updateFirstName(doctorId, first_name);
      if (!updated) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      return res.status(200).json({
        message: "First name updated successfully",
        doctor: updated,
      });
    } catch (error) {
      console.error("Error updating doctor first name:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateLastName(req, res) {
    try {
      const doctorId = parseIdOrRespond(req.params.id, res, "doctor ID");
      if (!doctorId) return;

      const { last_name } = req.body;
      if (typeof last_name !== "string" || !last_name.trim()) {
        return res.status(400).json({ message: "last_name is required" });
      }

      const updated = await DoctorModel.updateLastName(doctorId, last_name);
      if (!updated) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      return res.status(200).json({
        message: "Last name updated successfully",
        doctor: updated,
      });
    } catch (error) {
      console.error("Error updating doctor last name:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updatePhoneNumber(req, res) {
    try {
      const doctorId = parseIdOrRespond(req.params.id, res, "doctor ID");
      if (!doctorId) return;

      const { phone_number } = req.body;
      const updated = await DoctorModel.updatePhoneNumber(
        doctorId,
        phone_number ?? null,
      );
      if (!updated) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      return res.status(200).json({
        message: "Phone number updated successfully",
        doctor: updated,
      });
    } catch (error) {
      console.error("Error updating doctor phone number:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateSpecialization(req, res) {
    try {
      const doctorId = parseIdOrRespond(req.params.id, res, "doctor ID");
      if (!doctorId) return;

      const { specialization } = req.body;
      if (typeof specialization !== "string" || !specialization.trim()) {
        return res.status(400).json({ message: "specialization is required" });
      }

      const updated = await DoctorModel.updateSpecialization(
        doctorId,
        specialization,
      );
      if (!updated) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      return res.status(200).json({
        message: "Specialization updated successfully",
        doctor: updated,
      });
    } catch (error) {
      console.error("Error updating doctor specialization:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
