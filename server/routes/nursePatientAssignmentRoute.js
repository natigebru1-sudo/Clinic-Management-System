import { Router } from "express";
import { NursePatientAssignmentController } from "../controllers/nursePatientAssignmentController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createNurseAssignmentSchema,
  getNurseAssignmentSchema,
  listNurseAssignmentsSchema,
  updateNurseAssignmentSchema,
  updateNurseAssignmentStatusSchema,
} from "../validators/nurseAssignmentSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "doctor"),
  validate(createNurseAssignmentSchema),
  NursePatientAssignmentController.create,
);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse"),
  validate(listNurseAssignmentsSchema),
  NursePatientAssignmentController.getAll,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse"),
  validate(getNurseAssignmentSchema),
  NursePatientAssignmentController.getById,
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "doctor", "nurse"),
  validate(updateNurseAssignmentStatusSchema),
  NursePatientAssignmentController.updateStatus,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "doctor"),
  validate(updateNurseAssignmentSchema),
  NursePatientAssignmentController.update,
);

router.delete(
  "/:id",
  authorizeRoles("admin", "doctor"),
  validate(getNurseAssignmentSchema),
  NursePatientAssignmentController.delete,
);

export default router;
