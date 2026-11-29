import { z } from "zod";
import {
  dateStringSchema,
  idParamSchema,
  nonEmptyString,
  optionalNullableString,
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

export const createPatientSchema = z.object({
  body: z
    .object({
      email: z.string().trim().email("Valid email is required").max(150),
      password: z
        .string()
        .min(8, "Password must be at least 8 characters long")
        .max(255)
        .optional(),
      hashed_password: z
        .string()
        .min(8, "Password must be at least 8 characters long")
        .max(255)
        .optional(),
      department: optionalNullableString(100),
      is_active: z.boolean().optional(),
      first_name: nonEmptyString("First name", 100),
      last_name: nonEmptyString("Last name", 100),
      date_of_birth: dateOfBirthSchema,
      phone_number: optionalNullableString(30),
      demographic_region: nonEmptyString("Demographic region", 100),
    })
    .refine((data) => Boolean(data.password || data.hashed_password), {
      message: "Password is required",
      path: ["password"],
    }),
});

const staffRoleEnum = z.enum(
  ["admin", "doctor", "nurse", "receptionist", "lab_technician", "pharmacist"],
  {
    message: "Invalid staff role",
  },
);

export const createStaffBodySchema = z
  .object({
    email: z
      .string({ required_error: "Valid email is required" })
      .trim()
      .email("Valid email is required")
      .max(150),
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters long")
      .max(255),
    role: staffRoleEnum,
    department: optionalNullableString(100),
    is_active: z.boolean().optional(),
    first_name: optionalNullableString(100),
    last_name: optionalNullableString(100),
    phone_number: optionalNullableString(30),
    specialization: optionalNullableString(150),
    availability_status: z.enum(["available", "unavailable"]).optional(),
    licence_number: optionalNullableString(100),
  })
  .superRefine((data, ctx) => {
    if (
      [
        "doctor",
        "nurse",
        "receptionist",
        "lab_technician",
        "pharmacist",
      ].includes(data.role)
    ) {
      if (!data.first_name?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "first_name is required for this role",
          path: ["first_name"],
        });
      }
      if (!data.last_name?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "last_name is required for this role",
          path: ["last_name"],
        });
      }
      if (!data.phone_number?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "phone_number is required for this role",
          path: ["phone_number"],
        });
      }
    }

    if (
      ["doctor", "lab_technician"].includes(data.role) &&
      !data.specialization?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `specialization is required for ${data.role}`,
        path: ["specialization"],
      });
    }

    if (data.role === "pharmacist" && !data.licence_number?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "licence_number is required for pharmacist",
        path: ["licence_number"],
      });
    }
  });

export const createStaffSchema = {
  body: createStaffBodySchema,
};

export function validateCreateStaffInput(payload) {
  const result = createStaffBodySchema.safeParse(payload);
  if (result.success) {
    return [];
  }
  return result.error.issues.map((issue) => issue.message);
}

export const getUserByIdSchema = {
  params: idParamSchema,
};

export const getUsersByDepartmentSchema = {
  query: z.object({
    department: nonEmptyString("Department", 100).optional(),
  }),
  params: z
    .object({
      department: nonEmptyString("Department", 100).optional(),
    })
    .optional(),
};

export const updateUserEmailSchema = {
  params: idParamSchema,
  body: z.object({
    email: z
      .string({ required_error: "A valid email is required" })
      .trim()
      .email("A valid email is required")
      .max(150),
  }),
};

export const updateUserPasswordSchema = {
  params: idParamSchema,
  body: z.object({
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters long")
      .max(255),
  }),
};

export const updateUserDepartmentSchema = {
  params: idParamSchema,
  body: z.object({
    department: optionalNullableString(100),
  }),
};

export const updateUserIsActiveSchema = {
  params: idParamSchema,
  body: z.object({
    is_active: z.boolean({
      required_error: "is_active is required",
      invalid_type_error: "is_active must be a boolean",
    }),
  }),
};
