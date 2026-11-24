import { Router } from "express";
import { NurseController } from "../controllers/nurseController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  getNurseByIdSchema,
  getNurseByUserIdSchema,
  searchNursesSchema,
  updateNurseSchema,
} from "../validators/nurseSchema.js";

const router = Router();

router.use(authenticateToken);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  NurseController.getAllNurses,
);

router.get(
  "/search",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(searchNursesSchema),
  NurseController.searchNurses,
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
  "/:id",
  authorizeRoles("admin", "nurse"),
  validate(updateNurseSchema),
  NurseController.updateNurse,
);

export default router;
