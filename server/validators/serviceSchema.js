import { z } from "zod";
import { idParamSchema, nonEmptyString, moneySchema } from "./commonSchema.js";

export const createServiceSchema = {
  body: z.object({
    clinical_procedure: nonEmptyString("clinical_procedure", 255),
    cost: moneySchema,
    is_active: z.boolean().default(true),
  }),
};

export const getServiceByIdSchema = { params: idParamSchema };

export const updateServiceSchema = {
  params: idParamSchema,
  body: z
    .object({
      clinical_procedure: nonEmptyString("clinical_procedure", 255).optional(),
      cost: moneySchema.optional(),
      is_active: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const updateServiceStatusSchema = {
  params: idParamSchema,
  body: z.object({ is_active: z.boolean() }),
};
