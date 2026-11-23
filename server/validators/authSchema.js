import { z } from "zod";
import { optionalNullableString } from "./commonSchema.js";

export const registerSchema = {
  body: z.object({
    email: z.string().trim().email("Invalid email address").max(255),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters"),
    department: optionalNullableString(100),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
  }),
};
