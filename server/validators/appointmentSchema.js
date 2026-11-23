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

export const createAppointmentSchema = {
  body: z.object({
    patient_id: positiveInt,
    doctor_id: positiveInt,
    nurse_id: positiveInt.nullable().optional(),
    receptionist_id: positiveInt.nullable().optional(),
    appointment_date: dateStringSchema,
    appointment_time: timeStringSchema,
    status: appointmentStatusEnum.default("scheduled"),
  }),
};

export const getAppointmentByIdSchema = { params: idParamSchema };

export const filterAppointmentsSchema = {
  query: z.object({
    patient_id: positiveInt.optional(),
    doctor_id: positiveInt.optional(),
    nurse_id: positiveInt.optional(),
    appointment_date: dateStringSchema.optional(),
    status: appointmentStatusEnum.optional(),
  }),
};

export const updateAppointmentSchema = {
  params: idParamSchema,
  body: z
    .object({
      doctor_id: positiveInt.optional(),
      nurse_id: positiveInt.nullable().optional(),
      receptionist_id: positiveInt.nullable().optional(),
      appointment_date: dateStringSchema.optional(),
      appointment_time: timeStringSchema.optional(),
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
