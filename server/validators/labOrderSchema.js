import { z } from "zod";
import {
  idParamSchema,
  nonEmptyString,
  positiveIntSchema,
} from "./commonSchema.js";

const labOrderStatusEnum = z.enum(
  ["pending", "in_progress", "completed", "cancelled"],
  {
    message: "Invalid lab order status",
  },
);

export const createLabOrderSchema = z.object({
  body: z.object({
    patient_id: positiveIntSchema,
    appointment_id: positiveIntSchema.nullable().optional(),
    doctor_id: positiveIntSchema.optional(),
    lab_technician_id: positiveIntSchema.nullable().optional(),
    test_name: nonEmptyString("Test name", 255),
    result: z.string().trim().nullable().optional(),
    status: labOrderStatusEnum.optional(),
  }),
});

export const getLabOrderByIdSchema = z.object({
  params: idParamSchema,
});

export const updateLabOrderSchema = z.object({
  params: idParamSchema,
  body: z
    .object({
      lab_technician_id: positiveIntSchema.nullable().optional(),
      test_name: nonEmptyString("Test name", 255).optional(),
      result: z.string().trim().nullable().optional(),
      status: labOrderStatusEnum.optional(),
    })
    .refine(
      (data) =>
        data.lab_technician_id !== undefined ||
        data.test_name !== undefined ||
        data.result !== undefined ||
        data.status !== undefined,
      {
        message: "At least one field must be provided to update",
      },
    ),
});
