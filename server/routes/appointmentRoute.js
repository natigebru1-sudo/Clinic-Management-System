import { Router } from "express";
import { AppointmentController } from "../controllers/appointmentController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createAppointmentSchema,
  getAppointmentByIdSchema,
  filterAppointmentsSchema,
  updateAppointmentSchema,
  updateAppointmentStatusSchema,
} from "../validators/appointmentSchema.js";

const router = Router();

function requirePatientIdForStaffBooking(req, res, next) {
  if (req.user?.role !== "patient" && req.body.patient_id === undefined) {
    return res.status(400).json({ message: "patient_id is required" });
  }
  return next();
}

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "receptionist", "patient"),
  validate(createAppointmentSchema),
  requirePatientIdForStaffBooking,
  AppointmentController.createAppointment,
);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "receptionist", "patient"),
  validate(filterAppointmentsSchema),
  AppointmentController.filterAppointments,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "receptionist", "patient"),
  validate(getAppointmentByIdSchema),
  AppointmentController.getAppointmentById,
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "doctor", "receptionist"),
  validate(updateAppointmentStatusSchema),
  AppointmentController.updateAppointmentStatus,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "doctor", "receptionist"),
  validate(updateAppointmentSchema),
  AppointmentController.updateAppointment,
);

export default router;
