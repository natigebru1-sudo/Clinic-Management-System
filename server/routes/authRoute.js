import { Router } from "express";
import { AuthController } from "../controllers/authController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import { registerSchema, loginSchema } from "../validators/authSchema.js";

const router = Router();

router.post(
  "/register",
  authenticateToken,
  authorizeRoles("admin", "receptionist"),
  validate({ body: registerSchema }),
  AuthController.register,
);
router.post("/login", validate({ body: loginSchema }), AuthController.login);
router.post("/logout", authenticateToken, AuthController.logout);
router.get("/me", authenticateToken, AuthController.me);

export default router;
