import { z } from "zod";
import {
  idParamSchema,
  positiveInt,
  nonEmptyString,
  dateStringSchema,
} from "./commonSchema.js";

export const createMedicalRecordSchema = {
  body: z.object({
    patient_id: positiveInt,
    doctor_id: positiveInt,
    appointment_id: positiveInt.nullable().optional(),
    visit_date: dateStringSchema,
    diagnosis: nonEmptyString("diagnosis", 2000),
    treatment: nonEmptyString("treatment", 2000),
  }),
};

export const getMedicalRecordByIdSchema = { params: idParamSchema };

export const filterMedicalRecordsSchema = {
  query: z.object({
    patient_id: positiveInt.optional(),
    doctor_id: positiveInt.optional(),
    appointment_id: positiveInt.optional(),
    visit_date: dateStringSchema.optional(),
  }),
};

export const updateMedicalRecordSchema = {
  params: idParamSchema,
  body: z
    .object({
      appointment_id: positiveInt.nullable().optional(),
      visit_date: dateStringSchema.optional(),
      diagnosis: nonEmptyString("diagnosis", 2000).optional(),
      treatment: nonEmptyString("treatment", 2000).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};
