import { Router } from "express";
import { BillItemController } from "../controllers/billItemController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createBillItemSchema,
  getBillItemByIdSchema,
  getBillItemsByBillIdSchema,
  updateBillItemSchema,
} from "../validators/billItemSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "receptionist"),
  validate(createBillItemSchema),
  BillItemController.createBillItem,
);

router.get(
  "/bill/:billId",
  authorizeRoles("admin", "receptionist", "patient"),
  validate(getBillItemsByBillIdSchema),
  BillItemController.getBillItemsByBillId,
);

router.get(
  "/:id",
  authorizeRoles("admin", "receptionist", "patient"),
  validate(getBillItemByIdSchema),
  BillItemController.getBillItemById,
);

router.patch(
  "/:id",
  authorizeRoles("admin", "receptionist"),
  validate(updateBillItemSchema),
  BillItemController.updateBillItem,
);

router.delete(
  "/:id",
  authorizeRoles("admin", "receptionist"),
  validate(getBillItemByIdSchema),
  BillItemController.deleteBillItem,
);

export default router;
