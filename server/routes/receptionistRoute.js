import { Router } from "express";
import { ReceptionistController } from "../controllers/receptionistController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  getReceptionistByIdSchema,
  getReceptionistByUserIdSchema,
  searchReceptionistsSchema,
  updateReceptionistSchema,
} from "../validators/receptionistSchema.js";

const router = Router();

router.use(authenticateToken);

router.get(
  "/",
  authorizeRoles("admin", "receptionist"),
  ReceptionistController.getAllReceptionists,
);

router.get(
  "/search",
  authorizeRoles("admin", "receptionist"),
  validate(searchReceptionistsSchema),
  ReceptionistController.searchReceptionists,
);

router.get(
  "/user/:userId",
  authorizeRoles("admin", "receptionist"),
  validate(getReceptionistByUserIdSchema),
  ReceptionistController.getReceptionistByUserId,
);

router.get(
  "/:id",
  authorizeRoles("admin", "receptionist"),
  validate(getReceptionistByIdSchema),
  ReceptionistController.getReceptionistById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "receptionist"),
  validate(updateReceptionistSchema),
  ReceptionistController.updateReceptionist,
);

export default router;
