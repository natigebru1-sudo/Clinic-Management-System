import { z } from "zod";
import {
  idParamSchema,
  nonEmptyString,
  optionalNullableString,
  positiveIntSchema,
} from "./commonSchema.js";

const prescriptionStatusEnum = z.enum(["pending", "dispensed", "cancelled"], {
  message: "Invalid prescription status",
});

export const createPrescriptionSchema = z.object({
  body: z.object({
    patient_id: positiveIntSchema,
    appointment_id: positiveIntSchema.nullable().optional(),
    doctor_id: positiveIntSchema.optional(),
    pharmacist_id: positiveIntSchema.nullable().optional(),
    medication_name: nonEmptyString("Medication name", 255),
    dosage: nonEmptyString("Dosage", 150),
    instructions: optionalNullableString(500),
    status: prescriptionStatusEnum.optional(),
  }),
});

export const getPrescriptionByIdSchema = z.object({
  params: idParamSchema,
});

export const updatePrescriptionSchema = z.object({
  params: idParamSchema,
  body: z
    .object({
      pharmacist_id: positiveIntSchema.nullable().optional(),
      medication_name: nonEmptyString("Medication name", 255).optional(),
      dosage: nonEmptyString("Dosage", 150).optional(),
      instructions: optionalNullableString(500),
      status: prescriptionStatusEnum.optional(),
    })
    .refine(
      (data) =>
        data.pharmacist_id !== undefined ||
        data.medication_name !== undefined ||
        data.dosage !== undefined ||
        data.instructions !== undefined ||
        data.status !== undefined,
      {
        message: "At least one field must be provided to update",
      },
    ),
});
