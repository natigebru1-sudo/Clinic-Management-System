import { z } from "zod";

const normalizeNumericInput = (value) => {
  if (
    typeof value === "boolean" ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return Number.NaN;
  }
  if (
    (typeof value === "number" || typeof value === "string") &&
    !Number.isFinite(Number(value))
  ) {
    return Number.NaN;
  }
  return value;
};

export const positiveInt = z.preprocess(
  normalizeNumericInput,
  z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .int("Must be an integer")
    .positive("Must be a positive integer"),
);

// Keep the descriptive alias used by the clinical workflow schemas.
export const positiveIntSchema = positiveInt;

export const idParamSchema = z.object({
  id: positiveInt,
});

export const userIdParamSchema = z.object({
  userId: positiveInt,
});

export const nonEmptyString = (field, max = 255) =>
  z
    .string({ required_error: `${field} is required` })
    .trim()
    .min(1, `${field} cannot be empty`)
    .max(max, `${field} must be at most ${max} characters`);

export const optionalNullableString = (max = 255) =>
  z.string().trim().max(max).nullable().optional();

// Matches YYYY-MM-DD
export const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

// Matches HH:MM or HH:MM:SS (24-hour)
export const timeStringSchema = z
  .string()
  .trim()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
    "Time must be in HH:MM or HH:MM:SS format",
  );

export const moneySchema = z.preprocess(
  normalizeNumericInput,
  z.coerce
    .number({ invalid_type_error: "Amount must be a number" })
    .nonnegative("Amount cannot be negative"),
);
