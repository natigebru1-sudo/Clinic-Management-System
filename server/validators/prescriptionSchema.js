import { z } from "zod";
import { idParamSchema, positiveInt, nonEmptyString } from "./commonSchema.js";

export const createPrescriptionSchema = {
  body: z.object({
    patient_id: positiveInt,
    doctor_id: positiveInt,
    appointment_id: positiveInt.nullable().optional(),
    medication: nonEmptyString("medication", 255),
    dosage: nonEmptyString("dosage", 255),
    instructions: nonEmptyString("instructions", 2000),
  }),
};

export const getPrescriptionByIdSchema = { params: idParamSchema };

export const filterPrescriptionsSchema = {
  query: z.object({
    patient_id: positiveInt.optional(),
    doctor_id: positiveInt.optional(),
    appointment_id: positiveInt.optional(),
  }),
};

export const updatePrescriptionSchema = {
  params: idParamSchema,
  body: z
    .object({
      appointment_id: positiveInt.nullable().optional(),
      medication: nonEmptyString("medication", 255).optional(),
      dosage: nonEmptyString("dosage", 255).optional(),
      instructions: nonEmptyString("instructions", 2000).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};
