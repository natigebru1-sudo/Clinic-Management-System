import { z } from "zod";
import {
  idParamSchema,
  userIdParamSchema,
  positiveInt,
  nonEmptyString,
  optionalNullableString,
} from "./commonSchema.js";

export const createReceptionistSchema = {
  body: z.object({
    user_id: positiveInt,
    first_name: nonEmptyString("first_name", 100),
    last_name: nonEmptyString("last_name", 100),
    phone_number: optionalNullableString(30),
  }),
};

export const getReceptionistByIdSchema = { params: idParamSchema };
export const getReceptionistByUserIdSchema = { params: userIdParamSchema };

export const updateReceptionistSchema = {
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("first_name", 100).optional(),
      last_name: nonEmptyString("last_name", 100).optional(),
      phone_number: optionalNullableString(30),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};
