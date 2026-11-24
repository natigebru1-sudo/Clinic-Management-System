import { Router } from "express";
import { PatientController } from "../controllers/patientController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  getPatientByIdSchema,
  getPatientByUserIdSchema,
  searchPatientsSchema,
  updatePatientSchema,
} from "../validators/patientSchema.js";

const router = Router();

router.use(authenticateToken);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  PatientController.getAllPatients,
);

router.get(
  "/search",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(searchPatientsSchema),
  PatientController.searchPatients,
);

router.get(
  "/user/:userId",
  authorizeRoles("admin", "doctor", "nurse", "receptionist", "patient"),
  validate(getPatientByUserIdSchema),
  PatientController.getPatientByUserId,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "receptionist", "patient"),
  validate(getPatientByIdSchema),
  PatientController.getPatientById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "receptionist", "patient"),
  validate(updatePatientSchema),
  PatientController.updatePatient,
);

export default router;
