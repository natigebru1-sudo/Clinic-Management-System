import { Router } from "express";
import { DoctorController } from "../controllers/doctorController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";

const router = Router();

router.use(authenticateToken);

router.post("/", authorizeRoles("admin"), DoctorController.createDoctor);

router.get("/user/:userId", DoctorController.getDoctorByUserId);
router.get("/search/first-name", DoctorController.getDoctorsByFirstName);
router.get("/search/last-name", DoctorController.getDoctorsByLastName);
router.get(
  "/search/specialization",
  DoctorController.getDoctorsBySpecialization,
);
router.get("/search/phone", DoctorController.getDoctorByPhoneNumber);

router.get("/:id", DoctorController.getDoctorById);

router.patch("/:id/first-name", DoctorController.updateFirstName);
router.patch("/:id/last-name", DoctorController.updateLastName);
router.patch("/:id/phone-number", DoctorController.updatePhoneNumber);
router.patch(
  "/:id/specialization",
  authorizeRoles("admin"),
  DoctorController.updateSpecialization,
);

export default router;
