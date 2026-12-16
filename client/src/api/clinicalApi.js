import { http } from "./http.js";

export const appointmentsApi = {
  list(params = {}, token, signal) {
    return http.get("/appointments", { params, token, signal });
  },

  search(filters = {}, token, signal) {
    return http.get("/appointments", { params: filters, token, signal });
  },

  getById(id, token, signal) {
    return http.get(`/appointments/${id}`, { token, signal });
  },

  create(appointmentPayload, token, signal) {
    return http.post("/appointments", appointmentPayload, { token, signal });
  },

  update(id, updates, token, signal) {
    return http.patch(`/appointments/${id}`, updates, { token, signal });
  },

  updateStatus(id, status, token, signal) {
    return http.patch(`/appointments/${id}/status`, { status }, { token, signal });
  },
};

export const medicalRecordsApi = {
  list(params = {}, token, signal) {
    return http.get("/medical-records", { params, token, signal });
  },

  search(filters = {}, token, signal) {
    return http.get("/medical-records", { params: filters, token, signal });
  },

  getById(id, token, signal) {
    return http.get(`/medical-records/${id}`, { token, signal });
  },

  create(recordPayload, token, signal) {
    return http.post("/medical-records", recordPayload, { token, signal });
  },

  update(id, updates, token, signal) {
    return http.patch(`/medical-records/${id}`, updates, { token, signal });
  },
};

export const prescriptionsApi = {
  list(params = {}, token, signal) {
    return http.get("/prescriptions", { params, token, signal });
  },

  search(filters = {}, token, signal) {
    return http.get("/prescriptions", { params: filters, token, signal });
  },

  create(prescriptionPayload, token, signal) {
    return http.post("/prescriptions", prescriptionPayload, { token, signal });
  },

  update(id, updates, token, signal) {
    return http.patch(`/prescriptions/${id}`, updates, { token, signal });
  },
};

export const nurseAssignmentsApi = {
  list(params = {}, token, signal) {
    return http.get("/nurse-assignments", { params, token, signal });
  },

  create(assignmentPayload, token, signal) {
    return http.post("/nurse-assignments", assignmentPayload, { token, signal });
  },

  update(id, updates, token, signal) {
    return http.patch(`/nurse-assignments/${id}`, updates, { token, signal });
  },

  updateStatus(id, updates, token, signal) {
    return http.patch(`/nurse-assignments/${id}/status`, updates, { token, signal });
  },

  delete(id, token, signal) {
    return http.delete(`/nurse-assignments/${id}`, { token, signal });
  },
};

export const servicesApi = {
  list(params = {}, token, signal) {
    return http.get("/services", { params, token, signal });
  },

  search(filters = {}, token, signal) {
    return http.get("/services", { params: filters, token, signal });
  },

  create(servicePayload, token, signal) {
    return http.post("/services", servicePayload, { token, signal });
  },

  update(id, updates, token, signal) {
    return http.patch(`/services/${id}`, updates, { token, signal });
  },
};

export const labOrdersApi = {
  list(params = {}, token, signal) {
    return http.get("/lab-orders", { params, token, signal });
  },

  search(filters = {}, token, signal) {
    return http.get("/lab-orders", { params: filters, token, signal });
  },

  getById(id, token, signal) {
    return http.get(`/lab-orders/${id}`, { token, signal });
  },

  create(orderPayload, token, signal) {
    return http.post("/lab-orders", orderPayload, { token, signal });
  },

  update(id, updates, token, signal) {
    return http.patch(`/lab-orders/${id}`, updates, { token, signal });
  },
};

export const billsApi = {
  list(params = {}, token, signal) {
    return http.get("/bills", { params, token, signal });
  },

  search(filters = {}, token, signal) {
    return http.get("/bills", { params: filters, token, signal });
  },

  getById(id, token, signal) {
    return http.get(`/bills/${id}`, { token, signal });
  },

  create(billPayload, token, signal) {
    return http.post("/bills", billPayload, { token, signal });
  },

  update(id, updates, token, signal) {
    return http.patch(`/bills/${id}`, updates, { token, signal });
  },

  markPaid(id, paymentMethod, token, signal) {
    return http.patch(
      `/bills/${id}/payment`,
      { status: "paid", payment_method: paymentMethod || "cash" },
      { token, signal },
    );
  },
};

export const clinicalApi = {
  appointments: appointmentsApi,
  medicalRecords: medicalRecordsApi,
  prescriptions: prescriptionsApi,
  services: servicesApi,
  bills: billsApi,
};
