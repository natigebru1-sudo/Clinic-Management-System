import { Router } from "express";
import { BillController } from "../controllers/billController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createBillSchema,
  getBillByIdSchema,
  filterBillsSchema,
  updateBillPaymentSchema,
} from "../validators/billSchema.js";

const router = Router();

router.use(authenticateToken);

router.post(
  "/",
  authorizeRoles("admin", "receptionist"),
  validate(createBillSchema),
  BillController.createBill,
);

router.get(
  "/",
  authorizeRoles("admin", "receptionist", "patient"),
  validate(filterBillsSchema),
  BillController.filterBills,
);

router.get(
  "/:id",
  authorizeRoles("admin", "receptionist", "patient"),
  validate(getBillByIdSchema),
  BillController.getBillById,
);

router.patch(
  "/:id/payment",
  authorizeRoles("admin", "receptionist"),
  validate(updateBillPaymentSchema),
  BillController.updateBillPayment,
);

export default router;
