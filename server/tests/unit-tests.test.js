import test from "node:test";
import assert from "node:assert/strict";
import { parsePositiveInt, tryParsePositiveInt } from "../utils/parseID.js";
import { sanitizeUser, sanitizeUsers } from "../utils/sanitize.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { createAppointmentSchema } from "../validators/appointmentSchema.js";
import { updatePatientSchema } from "../validators/patientSchema.js";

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
  assert.deepEqual(sanitizeUser({ id: 1, hashed_password: "secret", role: "doctor" }), { id: 1, role: "doctor" });
  assert.equal(sanitizeUser(null), null);
  assert.deepEqual(sanitizeUsers([null, { id: 2, hashed_password: "secret" }]), [{ id: 2 }]);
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
  assert.equal(createAppointmentSchema.body.safeParse({ doctor_id: 2, appointment_date: "2026-01-20", appointment_time: "09:30" }).success, true);
  assert.equal(createAppointmentSchema.body.safeParse({ doctor_id: 0, appointment_date: "bad", appointment_time: "25:99" }).success, false);
  assert.equal(updatePatientSchema.body.safeParse({ first_name: "Ada" }).success, true);
  assert.equal(updatePatientSchema.body.safeParse({}).success, false);
});
