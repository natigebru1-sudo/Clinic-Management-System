import { Router } from "express";
import { NurseController } from "../controllers/nurseController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createNurseSchema,
  getNurseByIdSchema,
  getNurseByUserIdSchema,
  getNursesByAvailabilitySchema,
  updateNurseSchema,
  updateNurseAvailabilitySchema,
} from "../validators/nurseSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin"),
  validate(createNurseSchema),
  NurseController.createNurse,
);

// Must come before /:id so "availability" isn't treated as an ID
router.get(
  "/availability",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(getNursesByAvailabilitySchema),
  NurseController.getNursesByAvailability,
);

router.get(
  "/user/:userId",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(getNurseByUserIdSchema),
  NurseController.getNurseByUserId,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(getNurseByIdSchema),
  NurseController.getNurseById,
);

router.patch(
  "/:id/availability",
  authorizeRoles("admin", "nurse"),
  validate(updateNurseAvailabilitySchema),
  NurseController.updateNurseAvailability,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "nurse"),
  validate(updateNurseSchema),
  NurseController.updateNurse,
);

export default router;
