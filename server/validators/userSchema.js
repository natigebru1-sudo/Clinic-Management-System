import { z } from "zod";
import {
  idParamSchema,
  nonEmptyString,
  optionalNullableString,
} from "./commonSchema.js";

export const userRoleEnum = z.enum([
  "admin",
  "patient",
  "doctor",
  "nurse",
  "receptionist",
]);

export const getUserByIdSchema = { params: idParamSchema };

export const getUsersByDepartmentSchema = {
  query: z.object({
    department: nonEmptyString("department", 100),
  }),
};

export const updateUserEmailSchema = {
  params: idParamSchema,
  body: z.object({
    email: z.string().trim().email("Invalid email address").max(255),
  }),
};

export const updateUserPasswordSchema = {
  params: idParamSchema,
  body: z.object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128),
  }),
};

export const updateUserDepartmentSchema = {
  params: idParamSchema,
  body: z.object({
    department: optionalNullableString(100),
  }),
};

export const updateUserRoleSchema = {
  params: idParamSchema,
  body: z.object({
    role: userRoleEnum,
  }),
};

export const updateUserStatusSchema = {
  params: idParamSchema,
  body: z.object({
    is_active: z.boolean({ required_error: "is_active must be a boolean" }),
  }),
};
