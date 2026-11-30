import { useCallback, useEffect, useRef, useState } from "react";
import { directoryApi } from "../api/directoryApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

function extractUpdatedRecord(response, fallbackId) {
  if (response && typeof response === "object") {
    const nestedRecord = Object.values(response).find(
      (value) => value && typeof value === "object" && !Array.isArray(value) &&
        ("id" in value || "user_id" in value || Object.keys(value).some((key) => key.endsWith("_id"))),
    );
    if (nestedRecord) return nestedRecord;
    if (
      response.data &&
      typeof response.data === "object" &&
      !Array.isArray(response.data)
    ) {
      return response.data;
    }
    if (response.record && typeof response.record === "object") {
      return response.record;
    }
    if ("id" in response || "user_id" in response) {
      return response;
    }
  }
  return { id: fallbackId };
}

function getRecordId(record) {
  return (
    record?.id ?? record?.user_id ?? record?.patient_id ?? record?.doctor_id
      ?? record?.nurse_id ?? record?.receptionist_id ?? record?.lab_technician_id
      ?? record?.pharmacist_id
  );
}

export function useDirectory(resourceName, initialFilters = {}) {
  const { token, logout } = useAuth();
  const resourceApi = directoryApi[resourceName];

  const [records, setRecords] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const abortControllerRef = useRef(null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const fetchRecords = useCallback(
    async (activeFilters = filtersRef.current) => {
      if (!resourceApi) {
        setError(`Unknown directory resource: "${resourceName}"`);
        setLoading(false);
        return [];
      }

      if (!token) {
        setRecords([]);
        setLoading(false);
        return [];
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const response = await resourceApi.list({}, token, controller.signal);
        const items = extractCollection(response);
        const query = String(activeFilters.q || "").trim().toLowerCase();
        const status = String(activeFilters.status || "").trim().toLowerCase();
        const filteredItems = items.filter((item) => {
          const matchesQuery = !query || Object.values(item).some((value) =>
            String(value ?? "").toLowerCase().includes(query),
          );
          const itemStatus = String(
            item.availability_status ?? item.status ??
              (item.is_active === undefined ? "" : item.is_active ? "active" : "inactive"),
          ).toLowerCase();
          const matchesOtherFilters = Object.entries(activeFilters).every(([key, value]) => {
            if (["q", "status"].includes(key) || value === undefined || String(value).trim() === "") return true;
            return String(item[key] ?? "").toLowerCase().includes(String(value).trim().toLowerCase());
          });
          return matchesQuery && (!status || itemStatus === status) && matchesOtherFilters;
        });
        setRecords(filteredItems);
        return filteredItems;
      } catch (err) {
        if (err?.name === "AbortError") {
          return [];
        }
        if (err?.status === 401) {
          logout();
        }
        setError(err?.message || `Failed to load ${resourceName}`);
        return [];
      } finally {
        if (abortControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [resourceApi, resourceName, token, logout],
  );

  useEffect(() => {
    fetchRecords(filters);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchRecords, filters]);

  const search = useCallback((nextFilters = {}) => {
    setFilters((prev) => ({ ...prev, ...nextFilters }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  const refresh = useCallback(() => {
    return fetchRecords(filtersRef.current);
  }, [fetchRecords]);

  const updateRecord = useCallback(
    async (id, updates) => {
      if (!resourceApi) {
        throw new Error(`Unknown directory resource: "${resourceName}"`);
      }

      setSubmitting(true);
      setError(null);

      try {
        const response = await resourceApi.update(id, updates, token);
        const updated = extractUpdatedRecord(response, id);

        setRecords((prev) =>
          prev.map((item) => {
            const itemId = getRecordId(item);
            if (String(itemId) !== String(id)) return item;
            return {
              ...item,
              ...updates,
              ...(typeof updated === "object" ? updated : {}),
            };
          }),
        );

        return updated;
      } catch (err) {
        if (err?.status === 401) {
          logout();
        }
        const message =
          err?.message || `Failed to update ${resourceName} record`;
        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [resourceApi, resourceName, token, logout],
  );

  return {
    records,
    filters,
    loading,
    submitting,
    error,
    setFilters,
    search,
    resetFilters,
    refresh,
    updateRecord,
  };
}
