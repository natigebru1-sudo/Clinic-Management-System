import { Router } from "express";
import { UserController } from "../controllers/userController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  getUserByIdSchema,
  getUsersByDepartmentSchema,
  updateUserEmailSchema,
  updateUserPasswordSchema,
  updateUserDepartmentSchema,
  updateUserStatusSchema,
} from "../validators/userSchema.js";

const router = Router();

router.use(authenticateToken);

router.get(
  "/department",
  authorizeRoles("admin"),
  validate(getUsersByDepartmentSchema),
  UserController.getByDepartment,
);

router.get("/:id", validate(getUserByIdSchema), UserController.getById);

router.patch(
  "/:id/email",
  validate(updateUserEmailSchema),
  UserController.updateEmail,
);

router.patch(
  "/:id/password",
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
  validate(updateUserStatusSchema),
  UserController.updateIsActive,
);

export default router;
