import { z } from "zod";
import {
  idParamSchema,
  positiveInt,
  dateStringSchema,
  timeStringSchema,
} from "./commonSchema.js";

export const appointmentStatusEnum = z.enum([
  "scheduled",
  "completed",
  "cancelled",
]);

const appointmentDateSchema = dateStringSchema.refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  const isCalendarDate =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;
  return isCalendarDate && value >= new Date().toISOString().slice(0, 10);
}, "Appointment date must be today or in the future");

export const createAppointmentSchema = {
  body: z.object({
    patient_id: positiveInt.optional(),
    doctor_id: positiveInt,
    appointment_date: appointmentDateSchema,
    appointment_time: timeStringSchema,
    reason: z.string().trim().max(500).nullable().optional(),
    status: appointmentStatusEnum.default("scheduled"),
  }),
};

export const getAppointmentByIdSchema = { params: idParamSchema };

export const filterAppointmentsSchema = {
  query: z.object({
    patient_id: positiveInt.optional(),
    doctor_id: positiveInt.optional(),
    appointment_date: dateStringSchema.optional(),
    status: appointmentStatusEnum.optional(),
  }),
};

export const updateAppointmentSchema = {
  params: idParamSchema,
  body: z
    .object({
      doctor_id: positiveInt.optional(),
      appointment_date: appointmentDateSchema.optional(),
      appointment_time: timeStringSchema.optional(),
      reason: z.string().trim().max(500).nullable().optional(),
      status: appointmentStatusEnum.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const updateAppointmentStatusSchema = {
  params: idParamSchema,
  body: z.object({ status: appointmentStatusEnum }),
};
