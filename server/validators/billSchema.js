import { z } from "zod";
import {
  dateStringSchema,
  idParamSchema,
  positiveInt,
  moneySchema,
} from "./commonSchema.js";

export const billStatusEnum = z.enum(["pending", "paid", "cancelled"]);
export const paymentMethodEnum = z.enum(["cash", "credit_card", "insurance"]);

export const createBillSchema = {
  body: z
    .object({
      patient_id: positiveInt,
      appointment_id: positiveInt.nullable().optional(),
      date: dateStringSchema.optional(),
      total_amount: moneySchema.default(0),
      status: billStatusEnum.default("pending"),
      payment_method: paymentMethodEnum.nullable().optional(),
    })
    .refine((bill) => bill.status !== "paid" || Boolean(bill.payment_method), {
      message: "payment_method is required for a paid bill",
      path: ["payment_method"],
    }),
};

export const getBillByIdSchema = { params: idParamSchema };

export const filterBillsSchema = {
  query: z.object({
    patient_id: positiveInt.optional(),
    appointment_id: positiveInt.optional(),
    status: billStatusEnum.optional(),
    payment_method: paymentMethodEnum.optional(),
    date: dateStringSchema.optional(),
  }),
};

export const updateBillPaymentSchema = {
  params: idParamSchema,
  body: z
    .object({
      status: billStatusEnum,
      payment_method: paymentMethodEnum.nullable().optional(),
    })
    .refine((payment) => payment.status !== "paid" || Boolean(payment.payment_method), {
      message: "payment_method is required for a paid bill",
      path: ["payment_method"],
    }),
};
