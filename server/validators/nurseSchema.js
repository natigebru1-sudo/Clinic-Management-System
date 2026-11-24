import { z } from "zod";
import {
  idParamSchema,
  nonEmptyString,
  optionalNullableString,
  userIdParamSchema,
} from "./commonSchema.js";

const availabilityStatusEnum = z.enum(["available", "unavailable"], {
  message: "Availability status must be 'available' or 'unavailable'",
});

export const getNurseByIdSchema = z.object({
  params: idParamSchema,
});

export const getNurseByUserIdSchema = z.object({
  params: userIdParamSchema,
});

export const searchNursesSchema = z.object({
  query: z.object({
    first_name: optionalNullableString(100),
    last_name: optionalNullableString(100),
    phone_number: optionalNullableString(30),
    availability_status: availabilityStatusEnum.optional(),
  }),
});

export const updateNurseSchema = z.object({
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("First name", 100).optional(),
      last_name: nonEmptyString("Last name", 100).optional(),
      phone_number: nonEmptyString("Phone number", 30).optional(),
      availability_status: availabilityStatusEnum.optional(),
    })
    .refine(
      (data) =>
        data.first_name !== undefined ||
        data.last_name !== undefined ||
        data.phone_number !== undefined ||
        data.availability_status !== undefined,
      {
        message:
          "At least one field (first_name, last_name, phone_number, availability_status) must be provided",
      },
    ),
});
