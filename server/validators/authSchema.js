import { z } from "zod";
import { optionalNullableString } from "./commonSchema.js";
import { userRoleEnum } from "./userSchema.js";

export const registerSchema = z.object({
  email: z.string().trim().pipe(z.email("Invalid email address")).max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
  role: userRoleEnum.optional(),
  department: optionalNullableString(100),
});

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email("Invalid email address")),
  password: z.string().min(1, "Password is required"),
});
