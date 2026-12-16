import { expect, test } from "@playwright/test";
import process from "node:process";

test("receptionist logs in and books a future appointment", async ({ page, request }) => {
  const api = await request.newContext({ baseURL: process.env.TEST_API_URL });
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const adminEmail = process.env.TEST_ADMIN_EMAIL;
  const adminPassword = process.env.TEST_ADMIN_PASSWORD;

  const loginResponse = await api.post("/api/auth/login", {
    data: { email: adminEmail, password: adminPassword },
  });
  expect(loginResponse.status()).toBe(200);
  const { token } = await loginResponse.json();

  const patientResponse = await api.post("/api/users/patients", {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      email: `e2e-patient-${suffix}@example.invalid`,
      password: "Test-only-password-123!",
      first_name: "Browser",
      last_name: "Test Patient",
      demographic_region: "Test Region",
    },
  });
  expect(patientResponse.status()).toBe(201);
  const patientId = (await patientResponse.json()).user.profile.patient_id;

  const doctorResponse = await api.post("/api/users/staff", {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      email: `e2e-doctor-${suffix}@example.invalid`,
      password: "Test-only-password-123!",
      role: "doctor",
      first_name: "Browser",
      last_name: "Test Doctor",
      phone_number: "5550199",
      specialization: "Testing",
    },
  });
  expect(doctorResponse.status()).toBe(201);
  const doctorId = (await doctorResponse.json()).user.profile.doctor_id;
  await api.dispose();

  await page.goto("/login");
  await page.getByLabel("Email Address").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  const appointmentDateTime = futureLocalDateTime(30, 10, 20);
  const [date, time] = appointmentDateTime.split("T");
  await page.goto("/appointments");
  await page.getByLabel("Patient ID").fill(String(patientId));
  await page.getByLabel("Doctor ID").fill(String(doctorId));
  await page.getByLabel("Date & Time").fill(appointmentDateTime);
  await page.getByRole("button", { name: "Book" }).click();

  await expect(page.getByRole("cell", { name: `${date} ${time}` })).toBeVisible();
});

function futureLocalDateTime(daysAhead, hour, minute) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, minute, 0, 0);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(hour)}:${pad(minute)}`;
}
