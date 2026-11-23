import { z } from "zod";
import {
  idParamSchema,
  userIdParamSchema,
  positiveInt,
  nonEmptyString,
  optionalNullableString,
  dateStringSchema,
} from "./commonSchema.js";

export const createPatientSchema = {
  body: z.object({
    user_id: positiveInt,
    first_name: nonEmptyString("first_name", 100),
    last_name: nonEmptyString("last_name", 100),
    phone_number: optionalNullableString(30),
    date_of_birth: dateStringSchema,
    demographic_region: nonEmptyString("demographic_region", 100),
  }),
};

export const getPatientByIdSchema = { params: idParamSchema };
export const getPatientByUserIdSchema = { params: userIdParamSchema };

export const searchPatientsSchema = {
  query: z.object({
    first_name: z.string().trim().min(1).optional(),
    last_name: z.string().trim().min(1).optional(),
    phone_number: z.string().trim().min(1).optional(),
    demographic_region: z.string().trim().min(1).optional(),
  }),
};

export const updatePatientSchema = {
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("first_name", 100).optional(),
      last_name: nonEmptyString("last_name", 100).optional(),
      phone_number: optionalNullableString(30),
      date_of_birth: dateStringSchema.optional(),
      demographic_region: nonEmptyString("demographic_region", 100).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};
