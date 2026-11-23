import { z } from "zod";
import { idParamSchema, positiveInt, moneySchema } from "./commonSchema.js";

export const billStatusEnum = z.enum(["pending", "paid", "cancelled"]);
export const paymentMethodEnum = z.enum(["cash", "credit_card", "insurance"]);

export const createBillSchema = {
  body: z.object({
    patient_id: positiveInt,
    appointment_id: positiveInt.nullable().optional(),
    total_amount: moneySchema.default(0),
    status: billStatusEnum.default("pending"),
    payment_method: paymentMethodEnum.nullable().optional(),
  }),
};

export const getBillByIdSchema = { params: idParamSchema };

export const filterBillsSchema = {
  query: z.object({
    patient_id: positiveInt.optional(),
    appointment_id: positiveInt.optional(),
    status: billStatusEnum.optional(),
  }),
};

export const updateBillPaymentSchema = {
  params: idParamSchema,
  body: z.object({
    status: billStatusEnum,
    payment_method: paymentMethodEnum.nullable().optional(),
  }),
};
