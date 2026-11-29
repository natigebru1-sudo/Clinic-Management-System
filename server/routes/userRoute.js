import { Router } from "express";
import { UserController } from "../controllers/userController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createPatientSchema,
  createStaffSchema,
  getUserByIdSchema,
  getUsersByDepartmentSchema,
  updateUserDepartmentSchema,
  updateUserEmailSchema,
  updateUserIsActiveSchema,
  updateUserPasswordSchema,
} from "../validators/userSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/patients",
  authorizeRoles("admin", "receptionist"),
  validate(createPatientSchema),
  UserController.createPatient,
);

router.post(
  "/staff",
  authorizeRoles("admin"),
  validate(createStaffSchema),
  UserController.createStaff,
);

router.get(
  "/department",
  authorizeRoles("admin"),
  validate(getUsersByDepartmentSchema),
  UserController.getByDepartment,
);

router.get(
  "/:id",
  authorizeRoles(
    "admin",
    "doctor",
    "nurse",
    "receptionist",
    "lab_technician",
    "pharmacist",
    "patient",
  ),
  validate(getUserByIdSchema),
  UserController.getById,
);

router.patch(
  "/:id/email",
  authorizeRoles(
    "admin",
    "doctor",
    "nurse",
    "receptionist",
    "lab_technician",
    "pharmacist",
    "patient",
  ),
  validate(updateUserEmailSchema),
  UserController.updateEmail,
);

router.patch(
  "/:id/password",
  authorizeRoles(
    "admin",
    "doctor",
    "nurse",
    "receptionist",
    "lab_technician",
    "pharmacist",
    "patient",
  ),
  validate(updateUserPasswordSchema),
  UserController.updatePassword,
);

router.patch(
  "/:id/department",
  authorizeRoles("admin"),
  validate(updateUserDepartmentSchema),
  UserController.updateDepartment,
);

router.patch(
  "/:id/status",
  authorizeRoles("admin"),
  validate(updateUserIsActiveSchema),
  UserController.updateIsActive,
);

export default router;
