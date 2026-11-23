import { z } from "zod";
import {
  idParamSchema,
  userIdParamSchema,
  positiveInt,
  nonEmptyString,
  optionalNullableString,
} from "./commonSchema.js";

export const nurseAvailabilityEnum = z.enum(["available", "unavailable"]);

export const createNurseSchema = {
  body: z.object({
    user_id: positiveInt,
    first_name: nonEmptyString("first_name", 100),
    last_name: nonEmptyString("last_name", 100),
    phone_number: optionalNullableString(30),
    availability: nurseAvailabilityEnum.default("available"),
  }),
};

export const getNurseByIdSchema = { params: idParamSchema };
export const getNurseByUserIdSchema = { params: userIdParamSchema };

export const getNursesByAvailabilitySchema = {
  query: z.object({ availability: nurseAvailabilityEnum }),
};

export const updateNurseSchema = {
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("first_name", 100).optional(),
      last_name: nonEmptyString("last_name", 100).optional(),
      phone_number: optionalNullableString(30),
      availability: nurseAvailabilityEnum.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const updateNurseAvailabilitySchema = {
  params: idParamSchema,
  body: z.object({ availability: nurseAvailabilityEnum }),
};
