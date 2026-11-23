import { Router } from "express";
import { PrescriptionController } from "../controllers/prescriptionController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createPrescriptionSchema,
  getPrescriptionByIdSchema,
  filterPrescriptionsSchema,
  updatePrescriptionSchema,
} from "../validators/prescriptionSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "doctor"),
  validate(createPrescriptionSchema),
  PrescriptionController.createPrescription,
);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "patient"),
  validate(filterPrescriptionsSchema),
  PrescriptionController.filterPrescriptions,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "patient"),
  validate(getPrescriptionByIdSchema),
  PrescriptionController.getPrescriptionById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "doctor"),
  validate(updatePrescriptionSchema),
  PrescriptionController.updatePrescription,
);

export default router;
