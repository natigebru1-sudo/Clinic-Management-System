import { Router } from "express";
import { LabTechnicianController } from "../controllers/labTechnicianController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  getLabTechnicianByIdSchema,
  getLabTechnicianByUserIdSchema,
  updateLabTechnicianSchema,
} from "../validators/labTechnicianSchema.js";

const router = Router();

router.use(authenticateToken);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "lab_technician"),
  LabTechnicianController.getAll,
);

router.get(
  "/user/:userId",
  authorizeRoles("admin", "doctor", "lab_technician"),
  validate(getLabTechnicianByUserIdSchema),
  LabTechnicianController.getByUserId,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "lab_technician"),
  validate(getLabTechnicianByIdSchema),
  LabTechnicianController.getById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "lab_technician"),
  validate(updateLabTechnicianSchema),
  LabTechnicianController.update,
);

export default router;
