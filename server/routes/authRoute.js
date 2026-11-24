import { Router } from "express";
import { AuthController } from "../controllers/authController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { validate } from "../middlewares/validate.js";
import { loginSchema } from "../validators/authSchema.js";

const router = Router();

router.post("/login", validate({ body: loginSchema }), AuthController.login);
router.post("/logout", authenticateToken, AuthController.logout);
router.get("/me", authenticateToken, AuthController.me);

export default router;
