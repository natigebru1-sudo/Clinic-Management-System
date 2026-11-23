import { Router } from "express";
import { PatientController } from "../controllers/patientController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createPatientSchema,
  getPatientByIdSchema,
  getPatientByUserIdSchema,
  searchPatientsSchema,
  updatePatientSchema,
} from "../validators/patientSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "receptionist"),
  validate(createPatientSchema),
  PatientController.createPatient,
);

router.get(
  "/search",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(searchPatientsSchema),
  PatientController.searchPatients,
);

router.get(
  "/user/:userId",
  validate(getPatientByUserIdSchema),
  PatientController.getPatientByUserId,
);

router.get(
  "/:id",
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
