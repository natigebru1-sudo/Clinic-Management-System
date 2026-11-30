import { z } from "zod";
import { idParamSchema, positiveInt, moneySchema } from "./commonSchema.js";

export const createBillItemSchema = {
  body: z.object({
    bill_id: positiveInt,
    service_id: positiveInt,
    quantity: positiveInt.default(1),
    unit_price: moneySchema,
  }),
};

export const getBillItemByIdSchema = { params: idParamSchema };

export const getBillItemsByBillIdSchema = {
  params: z.object({ billId: positiveInt }),
};

export const updateBillItemSchema = {
  params: idParamSchema,
  body: z
    .object({
      quantity: positiveInt.optional(),
      unit_price: moneySchema.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};
