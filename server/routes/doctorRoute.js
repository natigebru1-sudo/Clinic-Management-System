import { Router } from "express";
import { DoctorController } from "../controllers/doctorController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  getDoctorByIdSchema,
  getDoctorByUserIdSchema,
  searchDoctorsSchema,
  updateDoctorSchema,
} from "../validators/doctorSchema.js";

const router = Router();

router.use(authenticateToken);

router.get(
  "/",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  DoctorController.getAllDoctors,
);

router.get(
  "/search",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(searchDoctorsSchema),
  DoctorController.searchDoctors,
);

router.get(
  "/user/:userId",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(getDoctorByUserIdSchema),
  DoctorController.getDoctorByUserId,
);

router.get(
  "/:id",
  authorizeRoles("admin", "doctor", "nurse", "receptionist"),
  validate(getDoctorByIdSchema),
  DoctorController.getDoctorById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "doctor"),
  validate(updateDoctorSchema),
  DoctorController.updateDoctor,
);

export default router;
