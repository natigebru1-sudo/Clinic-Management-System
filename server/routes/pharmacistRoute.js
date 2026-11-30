import { Router } from "express";
import { PharmacistController } from "../controllers/pharmacistController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  getPharmacistByIdSchema,
  getPharmacistByUserIdSchema,
  updatePharmacistSchema,
} from "../validators/pharmacistSchema.js";

const router = Router();

router.use(authenticateToken);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "pharmacist"),
  PharmacistController.getAll,
);

router.get(
  "/user/:userId",
  authorizeRoles("admin", "doctor", "pharmacist"),
  validate(getPharmacistByUserIdSchema),
  PharmacistController.getByUserId,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "pharmacist"),
  validate(getPharmacistByIdSchema),
  PharmacistController.getById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "pharmacist"),
  validate(updatePharmacistSchema),
  PharmacistController.update,
);

export default router;
