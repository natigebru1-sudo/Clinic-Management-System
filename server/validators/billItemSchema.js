import { z } from "zod";
import { idParamSchema, positiveInt } from "./commonSchema.js";

export const createBillItemSchema = {
  body: z.object({
    bill_id: positiveInt,
    service_id: positiveInt,
    quantity: positiveInt.default(1),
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
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};
