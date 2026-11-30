import { Router } from "express";
import { PrescriptionController } from "../controllers/prescriptionController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createPrescriptionSchema,
  getPrescriptionByIdSchema,
  updatePrescriptionSchema,
} from "../validators/prescriptionSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "doctor"),
  validate(createPrescriptionSchema),
  PrescriptionController.create,
);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "pharmacist", "patient"),
  PrescriptionController.getAll,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "pharmacist", "patient"),
  validate(getPrescriptionByIdSchema),
  PrescriptionController.getById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "doctor", "pharmacist"),
  validate(updatePrescriptionSchema),
  PrescriptionController.update,
);

export default router;
