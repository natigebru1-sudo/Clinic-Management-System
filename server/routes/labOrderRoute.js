import { Router } from "express";
import { LabOrderController } from "../controllers/labOrderController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createLabOrderSchema,
  getLabOrderByIdSchema,
  updateLabOrderSchema,
} from "../validators/labOrderSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "doctor"),
  validate(createLabOrderSchema),
  LabOrderController.create,
);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "lab_technician", "patient"),
  LabOrderController.getAll,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "lab_technician", "patient"),
  validate(getLabOrderByIdSchema),
  LabOrderController.getById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "doctor", "lab_technician"),
  validate(updateLabOrderSchema),
  LabOrderController.update,
);

export default router;
