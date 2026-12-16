import { pool } from "../config/db.js";
import { LabOrderModel } from "../models/labOrderModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

async function getPatientIdForUser(userId) {
  const [rows] = await pool.execute(
    "SELECT patient_id FROM patient WHERE user_id = ? LIMIT 1",
    [userId],
  );
  return rows[0]?.patient_id ?? null;
}

async function getDoctorIdForUser(userId) {
  const [rows] = await pool.execute(
    "SELECT doctor_id FROM doctor WHERE user_id = ? LIMIT 1",
    [userId],
  );
  return rows[0]?.doctor_id ?? null;
}

async function getLabTechIdForUser(userId) {
  const [rows] = await pool.execute(
    "SELECT lab_technician_id FROM lab_technician WHERE user_id = ? LIMIT 1",
    [userId],
  );
  return rows[0]?.lab_technician_id ?? null;
}

export class LabOrderController {
  static async create(req, res) {
    try {
      const body = req.validated?.body || req.body;
      let doctorId = body.doctor_id;

      if (req.user?.role === "doctor") {
        doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId) {
          return res.status(403).json({ message: "Doctor profile not found" });
        }
      }
      if (!doctorId) {
        return res.status(400).json({ message: "doctor_id is required" });
      }
      if (body.appointment_id !== undefined && body.appointment_id !== null) {
        const [appointments] = await pool.execute(
          "SELECT patient_id, doctor_id FROM appointment WHERE appointment_id = ? LIMIT 1",
          [body.appointment_id],
        );
        const appointment = appointments[0];
        if (!appointment) {
          return res.status(404).json({ message: "Referenced appointment not found" });
        }
        if (
          Number(appointment.patient_id) !== Number(body.patient_id) ||
          Number(appointment.doctor_id) !== Number(doctorId)
        ) {
          return res.status(400).json({
            message: "Appointment must belong to the selected patient and doctor",
          });
        }
      }

      const order = await LabOrderModel.create({
        patient_id: body.patient_id,
        appointment_id: body.appointment_id ?? null,
        doctor_id: doctorId,
        lab_technician_id: body.lab_technician_id ?? null,
        test_name: body.test_name,
        result: body.result ?? null,
        status: body.status ?? "pending",
      });

      return res.status(201).json({
        message: "Lab order created successfully",
        lab_order: order,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({
          message:
            "Referenced patient, appointment, doctor, or lab technician does not exist",
        });
      }
      if (
        error.message?.includes("required") ||
        error.message?.includes("at most")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating lab order:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getAll(req, res) {
    try {
      if (req.user?.role === "patient") {
        const patientId = await getPatientIdForUser(req.user.user_id);
        if (!patientId) {
          return res.status(200).json({ lab_orders: [] });
        }
        const orders = await LabOrderModel.findByPatientId(patientId);
        return res.status(200).json({ lab_orders: orders });
      }

      if (req.user?.role === "lab_technician") {
        const technicianId = await getLabTechIdForUser(req.user.user_id);
        if (!technicianId) return res.status(200).json({ lab_orders: [] });
        const orders = await LabOrderModel.findAll({ lab_technician_id: technicianId });
        return res.status(200).json({ lab_orders: orders });
      }
      if (req.user?.role === "doctor") {
        const doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId) return res.status(200).json({ lab_orders: [] });
        const orders = await LabOrderModel.findAll({ doctor_id: doctorId });
        return res.status(200).json({ lab_orders: orders });
      }

      const orders = await LabOrderModel.findAll();
      return res.status(200).json({ lab_orders: orders });
    } catch (error) {
      console.error("Error fetching lab orders:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getById(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid lab order ID" });
      }

      const order = await LabOrderModel.findById(id);
      if (!order) {
        return res.status(404).json({ message: "Lab order not found" });
      }

      if (req.user?.role === "patient") {
        const patientId = await getPatientIdForUser(req.user.user_id);
        if (order.patient_id !== patientId) {
          return res.status(403).json({ message: "Forbidden" });
        }
      }
      if (req.user?.role === "lab_technician") {
        const technicianId = await getLabTechIdForUser(req.user.user_id);
        if (!technicianId || Number(order.lab_technician_id) !== Number(technicianId)) {
          return res.status(403).json({ message: "Forbidden: lab order is not assigned to this technician" });
        }
      }
      if (req.user?.role === "doctor") {
        const doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId || Number(order.doctor_id) !== Number(doctorId)) {
          return res.status(403).json({ message: "Forbidden: lab order is not assigned to this doctor" });
        }
      }

      return res.status(200).json({ lab_order: order });
    } catch (error) {
      console.error("Error fetching lab order:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async update(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ message: "Invalid lab order ID" });
      }

      const existing = await LabOrderModel.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Lab order not found" });
      }

      const body = req.validated?.body || req.body;
      let techId = body.lab_technician_id;

      if (req.user?.role === "lab_technician") {
        techId = await getLabTechIdForUser(req.user.user_id);
        if (!techId) {
          return res.status(403).json({ message: "Lab technician profile not found" });
        }
        if (Number(existing.lab_technician_id) !== Number(techId)) {
          return res.status(403).json({ message: "Forbidden: lab order is not assigned to this technician" });
        }
        if (body.lab_technician_id !== undefined && Number(body.lab_technician_id) !== Number(techId)) {
          return res.status(403).json({ message: "Technicians cannot reassign lab orders" });
        }
        techId = existing.lab_technician_id;
      }
      if (req.user?.role === "doctor") {
        const doctorId = await getDoctorIdForUser(req.user.user_id);
        if (!doctorId || Number(existing.doctor_id) !== Number(doctorId)) {
          return res.status(403).json({ message: "Forbidden: lab order is not assigned to this doctor" });
        }
      }

      const updated = await LabOrderModel.update(id, {
        lab_technician_id: techId,
        test_name: body.test_name,
        result: body.result,
        status: body.status,
      });

      return res.status(200).json({
        message: "Lab order updated successfully",
        lab_order: updated,
      });
    } catch (error) {
      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res
          .status(400)
          .json({ message: "Referenced lab technician does not exist" });
      }
      if (
        error.message?.includes("Invalid status transition") ||
        error.message?.includes("required") ||
        error.message?.includes("at most")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating lab order:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
