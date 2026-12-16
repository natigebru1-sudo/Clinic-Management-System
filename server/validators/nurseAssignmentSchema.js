import { z } from "zod";
import { idParamSchema, positiveInt, optionalNullableString } from "./commonSchema.js";

const assignmentStatus = z.enum(["assigned", "in_progress", "completed", "cancelled"]);
const nullableId = positiveInt.nullable().optional();
const administeredAt = z.string().trim().min(1).nullable().optional();

const assignmentFields = {
  patient_id: positiveInt,
  doctor_id: nullableId,
  nurse_id: positiveInt,
  appointment_id: nullableId,
  prescription_id: nullableId,
  care_notes: optionalNullableString(5000),
  status: assignmentStatus.optional(),
  administered_at: administeredAt,
};

export const createNurseAssignmentSchema = {
  body: z.object({
    ...assignmentFields,
    patient_id: positiveInt,
    nurse_id: positiveInt,
  }),
};

export const getNurseAssignmentSchema = { params: idParamSchema };

export const listNurseAssignmentsSchema = {
  query: z.object({
    patient_id: positiveInt.optional(),
    doctor_id: positiveInt.optional(),
    nurse_id: positiveInt.optional(),
    appointment_id: positiveInt.optional(),
    prescription_id: positiveInt.optional(),
    status: assignmentStatus.optional(),
  }),
};

export const updateNurseAssignmentSchema = {
  params: idParamSchema,
  body: z.object({
    patient_id: positiveInt.optional(),
    doctor_id: nullableId,
    nurse_id: positiveInt.optional(),
    appointment_id: nullableId,
    prescription_id: nullableId,
    care_notes: optionalNullableString(5000),
    status: assignmentStatus.optional(),
    administered_at: administeredAt,
  }).refine((body) => Object.keys(body).length > 0, {
    message: "At least one field must be provided",
  }),
};

export const updateNurseAssignmentStatusSchema = {
  params: idParamSchema,
  body: z.object({
    status: assignmentStatus,
    administered_at: administeredAt,
  }),
};
