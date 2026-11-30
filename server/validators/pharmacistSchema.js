import { z } from "zod";
import {
  idParamSchema,
  nonEmptyString,
  userIdParamSchema,
} from "./commonSchema.js";

export const getPharmacistByIdSchema = z.object({
  params: idParamSchema,
});

export const getPharmacistByUserIdSchema = z.object({
  params: userIdParamSchema,
});

export const updatePharmacistSchema = z.object({
  params: idParamSchema,
  body: z
    .object({
      first_name: nonEmptyString("First name", 100).optional(),
      last_name: nonEmptyString("Last name", 100).optional(),
      phone_number: nonEmptyString("Phone number", 30).optional(),
      licence_number: nonEmptyString("Licence number", 100).optional(),
    })
    .refine(
      (data) =>
        data.first_name !== undefined ||
        data.last_name !== undefined ||
        data.phone_number !== undefined ||
        data.licence_number !== undefined,
      {
        message: "At least one field must be provided to update",
      },
    ),
});
