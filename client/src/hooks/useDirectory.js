import { useCallback, useEffect, useRef, useState } from "react";
import { directoryApi } from "../api/directoryApi.js";
import { useAuth } from "../context/authContext.jsx";

function hasActiveFilters(filters = {}) {
  return Object.values(filters).some((value) => {
    if (value === undefined || value === null) return false;
    return String(value).trim() !== "";
  });
}

function extractItems(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.records)) return response.records;
  return [];
}

function extractUpdatedRecord(response, fallbackId) {
  if (response && typeof response === "object") {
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
        const response = hasActiveFilters(activeFilters)
          ? await resourceApi.search(activeFilters, token, controller.signal)
          : await resourceApi.list({}, token, controller.signal);

        const items = extractItems(response);
        setRecords(items);
        return items;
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
