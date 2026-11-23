import { AppointmentModel } from "../models/appointmentModel.js";
import { PatientModel } from "../models/patientModel.js";
import { DoctorModel } from "../models/doctorModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "appointment ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class AppointmentController {
  static async createAppointment(req, res) {
    try {
      const {
        patient_id,
        doctor_id,
        nurse_id,
        receptionist_id,
        appointment_date,
        appointment_time,
        status,
      } = req.body;

      const patient = await PatientModel.findById(patient_id);
      if (!patient) {
        return res
          .status(404)
          .json({ message: "Referenced patient not found" });
      }

      const doctor = await DoctorModel.findById(doctor_id);
      if (!doctor) {
        return res.status(404).json({ message: "Referenced doctor not found" });
      }

      const appointment = await AppointmentModel.createAppointment({
        patient_id,
        doctor_id,
        nurse_id,
        receptionist_id,
        appointment_date,
        appointment_time,
        status,
      });

      return res.status(201).json({
        message: "Appointment created successfully",
        appointment,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on appointment" });
      }
      if (error.code === "ER_DUP_ENTRY") {
        return res
          .status(409)
          .json({ message: "Conflicting appointment record" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("appointment_date") ||
        error.message?.includes("appointment_time")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating appointment:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getAppointmentById(req, res) {
    try {
      const appointmentId = parseIdOrRespond(
        req.params.id,
        res,
        "appointment ID",
      );
      if (!appointmentId) return;

      const appointment = await AppointmentModel.findById(appointmentId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      return res.status(200).json({ appointment });
    } catch (error) {
      console.error("Error fetching appointment by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async filterAppointments(req, res) {
    try {
      const { patient_id, doctor_id, nurse_id, appointment_date, status } =
        req.query;

      const appointments = await AppointmentModel.findByFilters({
        patient_id,
        doctor_id,
        nurse_id,
        appointment_date,
        status,
      });

      return res.status(200).json({ appointments });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("appointment_date")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error filtering appointments:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateAppointment(req, res) {
    try {
      const appointmentId = parseIdOrRespond(
        req.params.id,
        res,
        "appointment ID",
      );
      if (!appointmentId) return;

      if (req.body.doctor_id !== undefined) {
        const doctor = await DoctorModel.findById(req.body.doctor_id);
        if (!doctor) {
          return res
            .status(404)
            .json({ message: "Referenced doctor not found" });
        }
      }

      const updated = await AppointmentModel.updateAppointment(
        appointmentId,
        req.body,
      );
      if (!updated) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      return res.status(200).json({
        message: "Appointment updated successfully",
        appointment: updated,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Invalid foreign key reference on appointment" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ") ||
        error.message?.includes("appointment_date") ||
        error.message?.includes("appointment_time")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating appointment:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateAppointmentStatus(req, res) {
    try {
      const appointmentId = parseIdOrRespond(
        req.params.id,
        res,
        "appointment ID",
      );
      if (!appointmentId) return;

      const updated = await AppointmentModel.updateStatus(
        appointmentId,
        req.body.status,
      );
      if (!updated) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      return res.status(200).json({
        message: "Appointment status updated successfully",
        appointment: updated,
      });
    } catch (error) {
      if (error.message?.startsWith("Invalid ")) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating appointment status:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
