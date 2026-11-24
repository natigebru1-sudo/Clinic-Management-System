import { z } from "zod";
import {
  idParamSchema,
  nonEmptyString,
  optionalNullableString,
  userIdParamSchema,
} from "./commonSchema.js";

export const getDoctorByIdSchema = z.object({
  params: idParamSchema,
});

export const getDoctorByUserIdSchema = z.object({
  params: userIdParamSchema,
});

export const searchDoctorsSchema = z.object({
  query: z.object({
    first_name: optionalNullableString(100),
    last_name: optionalNullableString(100),
    phone_number: optionalNullableString(30),
    specialization: optionalNullableString(150),
  }),
});

export const updateDoctorSchema = z.object({
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("First name", 100).optional(),
      last_name: nonEmptyString("Last name", 100).optional(),
      phone_number: nonEmptyString("Phone number", 30).optional(),
      specialization: nonEmptyString("Specialization", 150).optional(),
    })
    .refine(
      (data) =>
        data.first_name !== undefined ||
        data.last_name !== undefined ||
        data.phone_number !== undefined ||
        data.specialization !== undefined,
      {
        message:
          "At least one field (first_name, last_name, phone_number, specialization) must be provided",
      },
    ),
});
