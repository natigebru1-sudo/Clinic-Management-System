import { Router } from "express";
import { ServiceController } from "../controllers/serviceController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createServiceSchema,
  getServiceByIdSchema,
  updateServiceSchema,
  updateServiceStatusSchema,
} from "../validators/serviceSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin"),
  validate(createServiceSchema),
  ServiceController.createService,
);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "receptionist", "patient"),
  ServiceController.getAllServices,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "receptionist", "patient"),
  validate(getServiceByIdSchema),
  ServiceController.getServiceById,
);

router.patch(
  "/:id/status",
  authorizeRoles("admin"),
  validate(updateServiceStatusSchema),
  ServiceController.updateServiceStatus,
);

router.patch(
  "/:id",
  authorizeRoles("admin"),
  validate(updateServiceSchema),
  ServiceController.updateService,
);

export default router;
