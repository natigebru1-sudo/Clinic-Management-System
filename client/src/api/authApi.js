import { http } from "./http.js";

export function loginRequest(credentials, signal) {
  return http.post("auth/login", credentials, { signal });
}

export function fetchCurrentUser(token, signal) {
  return http.get("/auth/me", { token, signal });
}

export function fetchUserById(userId, token, signal) {
  return http.get(`/users/${userId}`, { token, signal });
}

export function createStaffWithProfile(staffPayload, token, signal) {
  return http.post("/users/staff", staffPayload, { token, signal });
}

export function createPatientWithProfile(patientPayload, token, signal) {
  return http.post("/users/patients", patientPayload, { token, signal });
}
