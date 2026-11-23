import { z } from "zod";
import {
  idParamSchema,
  userIdParamSchema,
  positiveInt,
  nonEmptyString,
  optionalNullableString,
} from "./commonSchema.js";

export const createDoctorSchema = {
  body: z.object({
    user_id: positiveInt,
    first_name: nonEmptyString("first_name", 100),
    last_name: nonEmptyString("last_name", 100),
    phone_number: optionalNullableString(30),
    specialization: nonEmptyString("specialization", 100),
  }),
};

export const getDoctorByIdSchema = { params: idParamSchema };
export const getDoctorByUserIdSchema = { params: userIdParamSchema };

export const getDoctorsByFirstNameSchema = {
  query: z.object({ first_name: nonEmptyString("first_name", 100) }),
};

export const getDoctorsByLastNameSchema = {
  query: z.object({ last_name: nonEmptyString("last_name", 100) }),
};

export const getDoctorsBySpecializationSchema = {
  query: z.object({ specialization: nonEmptyString("specialization", 100) }),
};

export const getDoctorByPhoneNumberSchema = {
  query: z.object({ phone_number: nonEmptyString("phone_number", 30) }),
};

export const updateDoctorFirstNameSchema = {
  params: idParamSchema,
  body: z.object({ first_name: nonEmptyString("first_name", 100) }),
};

export const updateDoctorLastNameSchema = {
  params: idParamSchema,
  body: z.object({ last_name: nonEmptyString("last_name", 100) }),
};

export const updateDoctorPhoneNumberSchema = {
  params: idParamSchema,
  body: z.object({ phone_number: optionalNullableString(30) }),
};

export const updateDoctorSpecializationSchema = {
  params: idParamSchema,
  body: z.object({ specialization: nonEmptyString("specialization", 100) }),
};
