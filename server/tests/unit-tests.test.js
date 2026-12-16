import test from "node:test";
import assert from "node:assert/strict";
import { parsePositiveInt, tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { createAppointmentSchema } from "../validators/appointmentSchema.js";
import { updatePatientSchema } from "../validators/patientSchema.js";
import {
  createNurseAssignmentSchema,
  updateNurseAssignmentStatusSchema,
  updateNurseAssignmentSchema,
} from "../validators/nurseAssignmentSchema.js";

test("parsePositiveInt accepts positive integers and trimmed digit strings", () => {
  assert.equal(parsePositiveInt(12), 12);
  assert.equal(parsePositiveInt(" 42 "), 42);
});

test("parsePositiveInt rejects invalid and unsafe values", () => {
  for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "", "1.2", "abc", null]) {
    assert.throws(() => parsePositiveInt(value));
    assert.equal(tryParsePositiveInt(value), null);
  }
});

test("sanitizeUser removes the password hash and rejects non-objects", () => {
  assert.deepEqual(sanitizeUser({ user_id: 1, hashed_password: "secret", role: "doctor" }), { user_id: 1, role: "doctor" });
  assert.equal(sanitizeUser(null), null);
  assert.deepEqual(sanitizeUsers([null, { user_id: 2, hashed_password: "secret" }]), [{ user_id: 2 }]);
  assert.deepEqual(sanitizeUsers({}), []);
});

test("authorizeRoles enforces authentication, active state, and role", () => {
  const invoke = (user) => {
    let status;
    let continued = false;
    const res = { status(code) { status = code; return this; }, json() { return this; } };
    authorizeRoles("admin")({ user }, res, () => { continued = true; });
    return { status, continued };
  };
  assert.equal(invoke({ role: "admin", is_active: true }).continued, true);
  assert.equal(invoke(null).status, 401);
  assert.equal(invoke({ role: "admin", is_active: false }).status, 403);
  assert.equal(invoke({ role: "patient", is_active: true }).status, 403);
});

test("appointment and patient schemas accept valid data and reject malformed data", () => {
  const futureDate = new Date();
  futureDate.setUTCDate(futureDate.getUTCDate() + 30);
  const appointmentDate = futureDate.toISOString().slice(0, 10);
  const pastDate = new Date();
  pastDate.setUTCDate(pastDate.getUTCDate() - 1);
  assert.equal(createAppointmentSchema.body.safeParse({ patient_id: 3, doctor_id: 2, appointment_date: appointmentDate, appointment_time: "09:30" }).success, true);
  assert.equal(createAppointmentSchema.body.safeParse({ doctor_id: 2, appointment_date: appointmentDate, appointment_time: "09:30" }).success, true);
  assert.equal(createAppointmentSchema.body.safeParse({ patient_id: 3, doctor_id: 2, appointment_date: pastDate.toISOString().slice(0, 10), appointment_time: "09:30" }).success, false);
  assert.equal(createAppointmentSchema.body.safeParse({ doctor_id: 0, appointment_date: "bad", appointment_time: "25:99" }).success, false);
  assert.equal(updatePatientSchema.body.safeParse({ first_name: "Ada" }).success, true);
  assert.equal(updatePatientSchema.body.safeParse({}).success, false);
});

test("nurse assignment schemas validate references, statuses, and non-empty updates", () => {
  assert.equal(createNurseAssignmentSchema.body.safeParse({
    patient_id: 3,
    nurse_id: 7,
    doctor_id: null,
    appointment_id: 9,
    prescription_id: null,
    care_notes: "Assist with medication administration",
  }).success, true);
  assert.equal(createNurseAssignmentSchema.body.safeParse({ patient_id: 0, nurse_id: 7 }).success, false);
  assert.equal(updateNurseAssignmentStatusSchema.body.safeParse({ status: "completed" }).success, true);
  assert.equal(updateNurseAssignmentStatusSchema.body.safeParse({ status: "dispensed" }).success, false);
  assert.equal(updateNurseAssignmentSchema.body.safeParse({}).success, false);
});
