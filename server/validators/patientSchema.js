import { z } from "zod";
import {
  dateStringSchema,
  idParamSchema,
  nonEmptyString,
  optionalNullableString,
  positiveInt,
  userIdParamSchema,
} from "./commonSchema.js";

const dateOfBirthSchema = dateStringSchema
  .refine((val) => {
    const [year, month, day] = val.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return false;
    }
    const todayUtc = new Date().toISOString().slice(0, 10);
    return year >= 1900 && val <= todayUtc;
  }, "Invalid or future date of birth")
  .nullable()
  .optional();

export const getPatientByIdSchema = {
  params: idParamSchema,
};

export const getPatientByUserIdSchema = {
  params: userIdParamSchema,
};

export const searchPatientsSchema = {
  query: z.object({
    first_name: optionalNullableString(100),
    last_name: optionalNullableString(100),
    phone_number: optionalNullableString(30),
    demographic_region: optionalNullableString(100),
  }),
};

export const updatePatientSchema = {
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("first_name", 100).optional(),
      last_name: nonEmptyString("last_name", 100).optional(),
      date_of_birth: dateOfBirthSchema,
      phone_number: optionalNullableString(30),
      demographic_region: nonEmptyString("demographic_region", 100).optional(),
    })
    .refine(
      (data) =>
        data.first_name !== undefined ||
        data.last_name !== undefined ||
        data.date_of_birth !== undefined ||
        data.phone_number !== undefined ||
        data.demographic_region !== undefined,
      {
        message:
          "At least one field (first_name, last_name, date_of_birth, phone_number, demographic_region) is required to update",
      },
    ),
};

export const patientUserIdFieldSchema = {
  user_id: positiveInt,
};
