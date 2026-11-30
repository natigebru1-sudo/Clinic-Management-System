import { z } from "zod";
import {
  idParamSchema,
  nonEmptyString,
  userIdParamSchema,
} from "./commonSchema.js";

export const getLabTechnicianByIdSchema = z.object({
  params: idParamSchema,
});

export const getLabTechnicianByUserIdSchema = z.object({
  params: userIdParamSchema,
});

export const updateLabTechnicianSchema = z.object({
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("First name", 100).optional(),
      last_name: nonEmptyString("Last name", 100).optional(),
      phone_number: nonEmptyString("Phone number", 30).optional(),
      specialization: nonEmptyString("Specialization", 150).optional(),
      availability_status: z
        .enum(["available", "unavailable"], {
          message: "Invalid availability_status",
        })
        .optional(),
    })
    .refine(
      (data) =>
        data.first_name !== undefined ||
        data.last_name !== undefined ||
        data.phone_number !== undefined ||
        data.specialization !== undefined ||
        data.availability_status !== undefined,
      {
        message: "At least one field must be provided to update",
      },
    ),
});
