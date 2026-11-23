import { Router } from "express";
import { MedicalController } from "../controllers/medicalController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createMedicalRecordSchema,
  getMedicalRecordByIdSchema,
  filterMedicalRecordsSchema,
  updateMedicalRecordSchema,
} from "../validators/medicalRecordSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "doctor"),
  validate(createMedicalRecordSchema),
  MedicalController.createMedicalRecord,
);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "patient"),
  validate(filterMedicalRecordsSchema),
  MedicalController.filterMedicalRecords,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "patient"),
  validate(getMedicalRecordByIdSchema),
  MedicalController.getMedicalRecordById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "doctor"),
  validate(updateMedicalRecordSchema),
  MedicalController.updateMedicalRecord,
);

export default router;
