import { http } from "./http.js";

function createDirectoryResource(basePath) {
  return {
    list(params = {}, token, signal) {
      return http.get(basePath, { params, token, signal });
    },

    search(filters = {}, token, signal) {
      return http.get(`${basePath}/search`, { params: filters, token, signal });
    },

    getById(id, token, signal) {
      return http.get(`${basePath}/${id}`, { token, signal });
    },

    update(id, updates = {}, token, signal) {
      const cleanUpdates = Object.fromEntries(
        Object.entries(updates).filter(([, value]) => {
          if (value === undefined || value === null) return false;
          if (typeof value === "string") return value.trim() !== "";
          return true;
        }),
      );

      return http.patch(`${basePath}/${id}`, cleanUpdates, { token, signal });
    },
  };
}

export const doctorsApi = createDirectoryResource("/doctors");
export const nursesApi = createDirectoryResource("/nurses");
export const receptionistsApi = createDirectoryResource("/receptionists");
export const patientsApi = createDirectoryResource("/patients");
export const labTechniciansApi = createDirectoryResource("/lab-technicians");
export const pharmacistsApi = createDirectoryResource("/pharmacists");

export const directoryApi = {
  doctors: doctorsApi,
  nurses: nursesApi,
  receptionists: receptionistsApi,
  patients: patientsApi,
  labTechnicians: labTechniciansApi,
  pharmacists: pharmacistsApi,
};
