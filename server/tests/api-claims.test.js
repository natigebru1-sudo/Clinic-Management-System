import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

const baseUrl = process.env.TEST_API_URL;
const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;

async function request(path, { token, method = "GET", body } = {}) {
  return fetch(new URL(path, baseUrl), {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

async function createAccount(token, path, body) {
  const response = await request(path, { token, method: "POST", body });
  assert.equal(response.status, 201);
  return response.json();
}

test("appointment, billing, clinical status, and access claims hold on the API", {
  skip: !baseUrl && "Run through npm run test:api against the isolated test database",
}, async () => {
  const adminLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: adminEmail, password: adminPassword },
  });
  assert.equal(adminLogin.status, 200);
  const adminLoginPayload = await adminLogin.json();
  assert.equal(adminLoginPayload.user.hashed_password, undefined);
  const adminToken = adminLoginPayload.token;

  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const patientAccount = await createAccount(adminToken, "/api/users/patients", {
    email: `api-patient-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    first_name: "API",
    last_name: "Patient",
    demographic_region: "Test Region",
  });
  const patientId = patientAccount.user.profile.patient_id;
  const patientUserId = patientAccount.user.user_id;

  const doctorAccount = await createAccount(adminToken, "/api/users/staff", {
    email: `api-doctor-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "doctor",
    first_name: "API",
    last_name: "Doctor",
    phone_number: "5550101",
    specialization: "Testing",
  });
  const doctorId = doctorAccount.user.profile.doctor_id;
  const otherDoctorAccount = await createAccount(adminToken, "/api/users/staff", {
    email: `api-doctor-other-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "doctor",
    first_name: "Other",
    last_name: "Doctor",
    phone_number: "5550103",
    specialization: "Testing",
  });
  const otherDoctorLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: `api-doctor-other-${suffix}@example.invalid`, password: "Test-only-password-123!" },
  });
  assert.equal(otherDoctorLogin.status, 200);
  const otherDoctorToken = (await otherDoctorLogin.json()).token;
  const doctorLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: `api-doctor-${suffix}@example.invalid`, password: "Test-only-password-123!" },
  });
  assert.equal(doctorLogin.status, 200);
  const doctorToken = (await doctorLogin.json()).token;

  const receptionistAccount = await createAccount(adminToken, "/api/users/staff", {
    email: `api-reception-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "receptionist",
    first_name: "API",
    last_name: "Receptionist",
    phone_number: "5550102",
  });
  const receptionistLogin = await request("/api/auth/login", {
    method: "POST",
    body: {
      email: `api-reception-${suffix}@example.invalid`,
      password: "Test-only-password-123!",
    },
  });
  assert.equal(receptionistLogin.status, 200);
  const receptionistToken = (await receptionistLogin.json()).token;

  const nurseAccount = await createAccount(adminToken, "/api/users/staff", {
    email: `api-nurse-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "nurse",
    first_name: "API",
    last_name: "Nurse",
    phone_number: `555${suffix.replace(/\D/g, "").slice(-7)}`,
  });
  const nurseToken = jwt.sign(
    { user_id: nurseAccount.user.user_id },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  const missingPatient = await request("/api/appointments", {
    token: receptionistToken,
    method: "POST",
    body: {
      doctor_id: doctorId,
      appointment_date: futureDate(30),
      appointment_time: "10:15",
    },
  });
  assert.equal(missingPatient.status, 400);
  assert.equal((await missingPatient.json()).message, "patient_id is required");

  const appointmentBody = {
    patient_id: patientId,
    doctor_id: doctorId,
    appointment_date: futureDate(30),
    appointment_time: "10:15",
    reason: "  Follow-up visit  ",
  };
  const firstAppointment = await request("/api/appointments", {
    token: receptionistToken,
    method: "POST",
    body: appointmentBody,
  });
  assert.equal(firstAppointment.status, 201);
  const createdAppointment = (await firstAppointment.json()).appointment;
  const appointmentId = createdAppointment.appointment_id;
  assert.equal(createdAppointment.reason, "Follow-up visit");

  const nurseAppointmentCreate = await request("/api/appointments", {
    token: nurseToken,
    method: "POST",
    body: appointmentBody,
  });
  assert.equal(nurseAppointmentCreate.status, 403);
  const nurseAppointmentEdit = await request(`/api/appointments/${appointmentId}`, {
    token: nurseToken,
    method: "PATCH",
    body: { reason: "Nurse cannot edit" },
  });
  assert.equal(nurseAppointmentEdit.status, 403);
  const nurseAppointmentStatus = await request(`/api/appointments/${appointmentId}/status`, {
    token: nurseToken,
    method: "PATCH",
    body: { status: "cancelled" },
  });
  assert.equal(nurseAppointmentStatus.status, 403);

  const otherDoctorAppointments = await request("/api/appointments", { token: otherDoctorToken });
  assert.deepEqual((await otherDoctorAppointments.json()).appointments, []);
  const otherDoctorAppointmentRead = await request(`/api/appointments/${appointmentId}`, { token: otherDoctorToken });
  assert.equal(otherDoctorAppointmentRead.status, 403);
  const otherDoctorPatientRead = await request(`/api/patients/${patientId}`, { token: otherDoctorToken });
  assert.equal(otherDoctorPatientRead.status, 403);

  const foreignAppointmentUpdate = await request(`/api/appointments/${appointmentId}`, {
    token: otherDoctorToken,
    method: "PATCH",
    body: { reason: "Unauthorized change" },
  });
  assert.equal(foreignAppointmentUpdate.status, 403);
  const foreignAppointmentStatus = await request(`/api/appointments/${appointmentId}/status`, {
    token: otherDoctorToken,
    method: "PATCH",
    body: { status: "cancelled" },
  });
  assert.equal(foreignAppointmentStatus.status, 403);
  const ownerAppointmentUpdate = await request(`/api/appointments/${appointmentId}`, {
    token: doctorToken,
    method: "PATCH",
    body: { reason: "Doctor reviewed reason" },
  });
  assert.equal(ownerAppointmentUpdate.status, 200);
  assert.equal((await ownerAppointmentUpdate.json()).appointment.reason, "Doctor reviewed reason");

  const medicalRecordResponse = await request("/api/medical-records", {
    token: adminToken,
    method: "POST",
    body: {
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_id: appointmentId,
      visit_date: futureDate(30),
      diagnosis: "Test diagnosis",
      treatment: "Test treatment",
    },
  });
  assert.equal(medicalRecordResponse.status, 201);
  const medicalRecordId = (await medicalRecordResponse.json()).medical_record.record_id;
  const otherDoctorRecords = await request("/api/medical-records", { token: otherDoctorToken });
  assert.equal((await otherDoctorRecords.json()).medical_records.some((record) => Number(record.record_id) === Number(medicalRecordId)), false);
  const otherDoctorRecordRead = await request(`/api/medical-records/${medicalRecordId}`, { token: otherDoctorToken });
  assert.equal(otherDoctorRecordRead.status, 403);
  assert.equal((await request("/api/medical-records", { token: nurseToken })).status, 403);
  assert.equal((await request(`/api/medical-records/${medicalRecordId}`, { token: nurseToken })).status, 403);

  const nurseAssignmentCreate = await request("/api/nurse-assignments", {
    token: doctorToken,
    method: "POST",
    body: {
      patient_id: patientId,
      nurse_id: nurseAccount.user.profile.nurse_id,
      appointment_id: appointmentId,
      care_notes: "Monitor recovery and assist with medication administration.",
    },
  });
  assert.equal(nurseAssignmentCreate.status, 201);
  const nurseAssignment = (await nurseAssignmentCreate.json()).assignment;
  const assignmentId = nurseAssignment.assignment_id;
  assert.equal(Number(nurseAssignment.doctor_id), Number(doctorId));
  assert.equal(nurseAssignment.status, "assigned");

  const nurseAssignments = await request("/api/nurse-assignments", { token: nurseToken });
  assert.equal((await nurseAssignments.json()).assignments.some((row) => Number(row.assignment_id) === Number(assignmentId)), true);
  assert.equal((await request(`/api/nurse-assignments/${assignmentId}`, { token: nurseToken })).status, 200);

  const nurseAssignmentStarted = await request(`/api/nurse-assignments/${assignmentId}/status`, {
    token: nurseToken,
    method: "PATCH",
    body: { status: "in_progress" },
  });
  assert.equal(nurseAssignmentStarted.status, 200);
  const nurseAssignmentCompleted = await request(`/api/nurse-assignments/${assignmentId}/status`, {
    token: nurseToken,
    method: "PATCH",
    body: { status: "completed" },
  });
  assert.equal(nurseAssignmentCompleted.status, 200);
  assert.ok((await nurseAssignmentCompleted.json()).assignment.administered_at);

  const nurseAssignmentEdit = await request(`/api/nurse-assignments/${assignmentId}`, {
    token: doctorToken,
    method: "PATCH",
    body: { care_notes: "Updated care plan." },
  });
  assert.equal(nurseAssignmentEdit.status, 200);
  assert.equal((await nurseAssignmentEdit.json()).assignment.care_notes, "Updated care plan.");

  const invalidNurseAssignment = await request("/api/nurse-assignments", {
    token: doctorToken,
    method: "POST",
    body: { patient_id: patientId, nurse_id: 999999 },
  });
  assert.equal(invalidNurseAssignment.status, 404);

  const nurseAssignmentDelete = await request(`/api/nurse-assignments/${assignmentId}`, {
    token: adminToken,
    method: "DELETE",
  });
  assert.equal(nurseAssignmentDelete.status, 200);
  assert.equal((await request(`/api/nurse-assignments/${assignmentId}`, { token: adminToken })).status, 404);

  const duplicateAppointment = await request("/api/appointments", {
    token: receptionistToken,
    method: "POST",
    body: appointmentBody,
  });
  assert.equal(duplicateAppointment.status, 409);

  const cancelled = await request(`/api/appointments/${appointmentId}/status`, {
    token: receptionistToken,
    method: "PATCH",
    body: { status: "cancelled" },
  });
  assert.equal(cancelled.status, 200);
  const rebooked = await request("/api/appointments", {
    token: receptionistToken,
    method: "POST",
    body: appointmentBody,
  });
  assert.equal(rebooked.status, 201);

  const serviceResponse = await request("/api/services", {
    token: adminToken,
    method: "POST",
    body: { clinical_procedure: `API Test Service ${suffix}`, cost: 12.34 },
  });
  assert.equal(serviceResponse.status, 201);
  const serviceId = (await serviceResponse.json()).service.service_id;

  const billResponse = await request("/api/bills", {
    token: receptionistToken,
    method: "POST",
    body: { patient_id: patientId, total_amount: 48.25 },
  });
  assert.equal(billResponse.status, 201);
  const bill = (await billResponse.json()).bill;
  assert.equal(Number(bill.total_amount), 48.25);

  const itemResponse = await request("/api/bill-items", {
    token: receptionistToken,
    method: "POST",
    body: { bill_id: bill.bill_id, service_id: serviceId, quantity: 2, unit_price: 0 },
  });
  assert.equal(itemResponse.status, 201);
  const itemPayload = await itemResponse.json();
  assert.equal(Number(itemPayload.bill_item.unit_price), 12.34);
  assert.equal(itemPayload.bill_total, 24.68);

  const updatedItem = await request(`/api/bill-items/${itemPayload.bill_item.bill_item_id}`, {
    token: receptionistToken,
    method: "PATCH",
    body: { quantity: 3, unit_price: 0 },
  });
  assert.equal(updatedItem.status, 200);
  assert.equal((await updatedItem.json()).bill_total, 37.02);

  const deletedItem = await request(`/api/bill-items/${itemPayload.bill_item.bill_item_id}`, {
    token: receptionistToken,
    method: "DELETE",
  });
  assert.equal(deletedItem.status, 200);
  assert.equal((await deletedItem.json()).bill_total, 0);

  const labOrderResponse = await request("/api/lab-orders", {
    token: adminToken,
    method: "POST",
    body: {
      patient_id: patientId,
      doctor_id: doctorId,
      test_name: `API Test Lab ${suffix}`,
    },
  });
  assert.equal(labOrderResponse.status, 201);
  const labOrder = (await labOrderResponse.json()).lab_order;

  const assignedTechAccount = await createAccount(adminToken, "/api/users/staff", {
    email: `api-tech-assigned-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "lab_technician",
    first_name: "Assigned",
    last_name: "Tech",
    phone_number: "5550104",
    specialization: "Laboratory",
  });
  const otherTechAccount = await createAccount(adminToken, "/api/users/staff", {
    email: `api-tech-other-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "lab_technician",
    first_name: "Other",
    last_name: "Tech",
    phone_number: "5550105",
    specialization: "Laboratory",
  });
  const assignedTechId = assignedTechAccount.user.profile.lab_technician_id;
  const assignedTechLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: `api-tech-assigned-${suffix}@example.invalid`, password: "Test-only-password-123!" },
  });
  const otherTechLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: `api-tech-other-${suffix}@example.invalid`, password: "Test-only-password-123!" },
  });
  assert.equal(assignedTechLogin.status, 200);
  assert.equal(otherTechLogin.status, 200);
  const assignedTechToken = (await assignedTechLogin.json()).token;
  const otherTechToken = (await otherTechLogin.json()).token;
  const assignedLab = await request("/api/lab-orders", {
    token: adminToken,
    method: "POST",
    body: { patient_id: patientId, doctor_id: doctorId, lab_technician_id: assignedTechId, test_name: `Assigned API Lab ${suffix}` },
  });
  assert.equal(assignedLab.status, 201);
  const assignedLabOrder = (await assignedLab.json()).lab_order;
  const assignedTechOrdersResponse = await request("/api/lab-orders", { token: assignedTechToken });
  assert.deepEqual((await assignedTechOrdersResponse.json()).lab_orders.map((order) => Number(order.lab_order_id)), [Number(assignedLabOrder.lab_order_id)]);
  const otherTechRead = await request(`/api/lab-orders/${assignedLabOrder.lab_order_id}`, { token: otherTechToken });
  assert.equal(otherTechRead.status, 403);
  const otherDoctorLabRead = await request(`/api/lab-orders/${assignedLabOrder.lab_order_id}`, { token: otherDoctorToken });
  assert.equal(otherDoctorLabRead.status, 403);
  const wrongTechEdit = await request(`/api/lab-orders/${assignedLabOrder.lab_order_id}`, {
    token: otherTechToken,
    method: "PATCH",
    body: { test_name: "Unauthorized edit" },
  });
  assert.equal(wrongTechEdit.status, 403);
  const ownerTechEdit = await request(`/api/lab-orders/${assignedLabOrder.lab_order_id}`, {
    token: assignedTechToken,
    method: "PATCH",
    body: { test_name: "Assigned technician update" },
  });
  assert.equal(ownerTechEdit.status, 200);
  assert.equal((await ownerTechEdit.json()).lab_order.lab_technician_id, assignedTechId);

  const completedLab = await request(`/api/lab-orders/${labOrder.lab_order_id}`, {
    token: adminToken,
    method: "PATCH",
    body: { status: "completed", result: "normal" },
  });
  assert.equal(completedLab.status, 200);
  assert.equal((await completedLab.json()).lab_order.status, "completed");

  const prescriptionResponse = await request("/api/prescriptions", {
    token: adminToken,
    method: "POST",
    body: {
      patient_id: patientId,
      doctor_id: doctorId,
      medication_name: `API Test Medication ${suffix}`,
      dosage: "Once daily",
    },
  });
  assert.equal(prescriptionResponse.status, 201);
  const prescription = (await prescriptionResponse.json()).prescription;

  const assignedPharmacistAccount = await createAccount(adminToken, "/api/users/staff", {
    email: `api-pharmacist-assigned-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "pharmacist",
    first_name: "Assigned",
    last_name: "Pharmacist",
    phone_number: "5550106",
    licence_number: `LIC-A-${suffix}`,
  });
  await createAccount(adminToken, "/api/users/staff", {
    email: `api-pharmacist-other-${suffix}@example.invalid`,
    password: "Test-only-password-123!",
    role: "pharmacist",
    first_name: "Other",
    last_name: "Pharmacist",
    phone_number: "5550107",
    licence_number: `LIC-B-${suffix}`,
  });
  const assignedPharmacistId = assignedPharmacistAccount.user.profile.pharmacist_id;
  const assignedPharmacistLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: `api-pharmacist-assigned-${suffix}@example.invalid`, password: "Test-only-password-123!" },
  });
  const otherPharmacistLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: `api-pharmacist-other-${suffix}@example.invalid`, password: "Test-only-password-123!" },
  });
  assert.equal(assignedPharmacistLogin.status, 200);
  assert.equal(otherPharmacistLogin.status, 200);
  const assignedPharmacistToken = (await assignedPharmacistLogin.json()).token;
  const otherPharmacistToken = (await otherPharmacistLogin.json()).token;
  const assignedPrescriptionResponse = await request("/api/prescriptions", {
    token: adminToken,
    method: "POST",
    body: { patient_id: patientId, doctor_id: doctorId, pharmacist_id: assignedPharmacistId, medication_name: "Assigned Medication", dosage: "Once daily" },
  });
  assert.equal(assignedPrescriptionResponse.status, 201);
  const assignedPrescription = (await assignedPrescriptionResponse.json()).prescription;
  const assignedPharmacistPrescriptions = await request("/api/prescriptions", { token: assignedPharmacistToken });
  assert.deepEqual((await assignedPharmacistPrescriptions.json()).prescriptions.map((item) => Number(item.prescription_id)), [Number(assignedPrescription.prescription_id)]);
  const otherPharmacistRead = await request(`/api/prescriptions/${assignedPrescription.prescription_id}`, { token: otherPharmacistToken });
  assert.equal(otherPharmacistRead.status, 403);
  const otherDoctorPrescriptionRead = await request(`/api/prescriptions/${assignedPrescription.prescription_id}`, { token: otherDoctorToken });
  assert.equal(otherDoctorPrescriptionRead.status, 403);
  const wrongPharmacistEdit = await request(`/api/prescriptions/${assignedPrescription.prescription_id}`, {
    token: otherPharmacistToken,
    method: "PATCH",
    body: { instructions: "Unauthorized edit" },
  });
  assert.equal(wrongPharmacistEdit.status, 403);
  const ownerPharmacistEdit = await request(`/api/prescriptions/${assignedPrescription.prescription_id}`, {
    token: assignedPharmacistToken,
    method: "PATCH",
    body: { instructions: "Take with food" },
  });
  assert.equal(ownerPharmacistEdit.status, 200);
  assert.equal((await ownerPharmacistEdit.json()).prescription.pharmacist_id, assignedPharmacistId);
  const dispensed = await request(`/api/prescriptions/${prescription.prescription_id}`, {
    token: adminToken,
    method: "PATCH",
    body: { status: "dispensed" },
  });
  assert.equal(dispensed.status, 200);
  assert.equal((await dispensed.json()).prescription.status, "dispensed");

  const patientLogin = await request("/api/auth/login", {
    method: "POST",
    body: {
      email: `api-patient-${suffix}@example.invalid`,
      password: "Test-only-password-123!",
    },
  });
  assert.equal(patientLogin.status, 200);
  const patientToken = (await patientLogin.json()).token;
  assert.equal((await request("/api/medical-records", { token: patientToken })).status, 403);
  assert.equal((await request(`/api/medical-records/${medicalRecordId}`, { token: patientToken })).status, 403);
  const forbidden = await request("/api/bills", {
    token: patientToken,
    method: "POST",
    body: {},
  });
  assert.equal(forbidden.status, 403);

  const expiredToken = jwt.sign(
    { user_id: patientUserId, role: "patient" },
    process.env.JWT_SECRET,
    { expiresIn: -1 },
  );
  const expiredResponse = await request("/api/patients", { token: expiredToken });
  assert.equal(expiredResponse.status, 401);
  assert.equal((await expiredResponse.json()).message, "Token has expired");
});

function futureDate(daysAhead) {
  const value = new Date();
  value.setUTCDate(value.getUTCDate() + daysAhead);
  return value.toISOString().slice(0, 10);
}
