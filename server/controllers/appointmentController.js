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

async function resolvePatientProfileForUser(user, res) {
  const authUserId = user?.user_id ?? user?.id;
  if (!authUserId) {
    res.status(401).json({ message: "Unauthorized user context" });
    return null;
  }

  const ownPatient = await PatientModel.findByUserId(authUserId);
  if (!ownPatient) {
    res.status(404).json({ message: "Patient profile not found" });
    return null;
  }

  return ownPatient;
}

export class AppointmentController {
  static async createAppointment(req, res) {
    try {
      let {
        patient_id,
        doctor_id,
        appointment_date,
        appointment_time,
        reason,
        status,
      } = req.body;

      if (req.user?.role === "patient") {
        const ownPatient = await resolvePatientProfileForUser(req.user, res);
        if (!ownPatient) return;
        patient_id = ownPatient.patient_id;
        status = "scheduled";
      } else if (patient_id === undefined) {
        return res.status(400).json({ message: "patient_id is required" });
      }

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

      if (status === undefined || status === "scheduled") {
        const hasConflict = await AppointmentModel.hasDoctorConflict({
          doctor_id,
          appointment_date,
          appointment_time,
        });
        if (hasConflict) {
          return res.status(409).json({
            message: "Doctor already has a scheduled appointment at this date and time",
          });
        }
      }
      const appointment = await AppointmentModel.createAppointment({
        patient_id,
        doctor_id,
        appointment_date,
        appointment_time,
        reason,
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
          .json({
            message: "Doctor already has a scheduled appointment at this date and time",
          });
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

      if (req.user?.role === "patient") {
        const ownPatient = await resolvePatientProfileForUser(req.user, res);
        if (!ownPatient) return;

        if (Number(appointment.patient_id) !== Number(ownPatient.patient_id)) {
          return res.status(403).json({
            message: "Forbidden: cannot access another patient's appointment",
          });
        }
      }
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor || Number(appointment.doctor_id) !== Number(doctor.doctor_id)) {
          return res.status(403).json({ message: "Forbidden: appointment is not assigned to this doctor" });
        }
      }

      return res.status(200).json({ appointment });
    } catch (error) {
      console.error("Error fetching appointment by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async filterAppointments(req, res) {
    try {
      let { patient_id, doctor_id, appointment_date, status } = req.query;

      if (req.user?.role === "patient") {
        const ownPatient = await resolvePatientProfileForUser(req.user, res);
        if (!ownPatient) return;
        patient_id = ownPatient.patient_id;
      }
      if (req.user?.role === "doctor") {
        const doctor = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctor) return res.status(403).json({ message: "Doctor profile not found" });
        doctor_id = doctor.doctor_id;
      }

      const appointments = await AppointmentModel.findByFilters({
        patient_id,
        doctor_id,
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

      const existing = await AppointmentModel.findById(appointmentId);
      if (!existing) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      if (req.user?.role === "doctor") {
        const doctorId = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctorId || Number(existing.doctor_id) !== Number(doctorId.doctor_id)) {
          return res.status(403).json({ message: "Forbidden: appointment is not assigned to this doctor" });
        }
      }

      const nextDoctorId =
        req.body.doctor_id !== undefined
          ? req.body.doctor_id
          : existing.doctor_id;
      const nextDate =
        req.body.appointment_date !== undefined
          ? req.body.appointment_date
          : existing.appointment_date;
      const nextTime =
        req.body.appointment_time !== undefined
          ? req.body.appointment_time
          : existing.appointment_time;
      const nextStatus = req.body.status ?? existing.status;

      if (req.body.doctor_id !== undefined) {
        const doctor = await DoctorModel.findById(req.body.doctor_id);
        if (!doctor) {
          return res
            .status(404)
            .json({ message: "Referenced doctor not found" });
        }
      }

      if (
        nextStatus === "scheduled" &&
        (req.body.doctor_id !== undefined ||
          req.body.appointment_date !== undefined ||
          req.body.appointment_time !== undefined)
      ) {
        const hasConflict = await AppointmentModel.hasDoctorConflict({
          doctor_id: nextDoctorId,
          appointment_date: nextDate,
          appointment_time: nextTime,
          exclude_appointment_id: appointmentId,
        });
        if (hasConflict) {
          return res.status(409).json({
            message: "Doctor already has an appointment at this date and time",
          });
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
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "Doctor already has a scheduled appointment at this date and time",
        });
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

      const existing = await AppointmentModel.findById(appointmentId);
      if (!existing) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      if (req.user?.role === "doctor") {
        const doctorId = await DoctorModel.findByUserId(req.user.user_id);
        if (!doctorId || Number(existing.doctor_id) !== Number(doctorId.doctor_id)) {
          return res.status(403).json({ message: "Forbidden: appointment is not assigned to this doctor" });
        }
      }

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
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "Doctor already has a scheduled appointment at this date and time",
        });
      }
      console.error("Error updating appointment status:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
