import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import EditRecordModal from "../components/common/editProfileModal.jsx";
import { appointmentsApi } from "../api/clinicalApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

const COLUMNS = [
  {
    key: "patient_name",
    label: "Patient",
    accessor: (r) => r?.patient_name || r?.patient?.full_name || r?.patient_id,
  },
  {
    key: "doctor_name",
    label: "Doctor",
    accessor: (r) => r?.doctor_name || r?.doctor?.full_name || r?.doctor_id,
  },
  {
    key: "appointment_date",
    label: "Date & Time",
    accessor: (r) => {
      const datePart = r?.appointment_date || r?.scheduled_at || r?.date || "";
      const timePart = r?.appointment_time ? ` ${r.appointment_time}` : "";
      return `${datePart}${timePart}`.trim() || "—";
    },
  },
  {
    key: "reason",
    label: "Reason",
    accessor: (r) => r?.reason || r?.notes || "—",
  },
  {
    key: "status",
    label: "Status",
    type: "badge",
    accessor: (r) => r?.status || "scheduled",
  },
];

const FILTER_FIELDS = [
  {
    name: "status",
    label: "Status",
    options: ["scheduled", "completed", "cancelled"],
  },
];

const EDIT_FIELDS = [
  { name: "appointment_date", label: "Date (YYYY-MM-DD)", type: "text" },
  { name: "appointment_time", label: "Time (HH:MM)", type: "text" },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: ["scheduled", "completed", "cancelled"],
  },
];

const INITIAL_FORM = {
  patient_id: "",
  doctor_id: "",
  scheduled_at: "",
};

function splitDateTimeLocal(value) {
  if (!value || typeof value !== "string" || !value.includes("T")) {
    return { appointment_date: value || "", appointment_time: "" };
  }
  const [appointment_date, rawTime] = value.split("T");
  const appointment_time = (rawTime || "").slice(0, 5);
  return { appointment_date, appointment_time };
}

export default function AppointmentPage() {
  const { user, token, hasRole } = useAuth();
  const canCreate = hasRole(["admin", "receptionist", "patient"]);
  const canEdit = hasRole(["admin", "doctor", "receptionist"]);
  const isPatient = user?.role === "patient";

  const [appointments, setAppointments] = useState([]);
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [editingAppointment, setEditingAppointment] = useState(null);
  const [newAppt, setNewAppt] = useState(INITIAL_FORM);

  const loadAppointments = useCallback(
    async (activeFilters = filters) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const cleanedFilters = Object.fromEntries(
          Object.entries(activeFilters).filter(
            ([, v]) => String(v ?? "").trim() !== "",
          ),
        );
        const list = extractCollection(await appointmentsApi.list(
          Object.fromEntries(Object.entries(cleanedFilters).filter(([key]) => key !== "q")), token,
        ));
        const query = String(cleanedFilters.q || "").toLowerCase();
        setAppointments(list.filter((row) => !query ||
          `${row.patient_first_name || ""} ${row.patient_last_name || ""} ${row.doctor_first_name || ""} ${row.doctor_last_name || ""} ${row.patient_id} ${row.doctor_id}`.toLowerCase().includes(query)));
      } catch (err) {
        setError(err?.message || "Failed to load appointments");
      } finally {
        setLoading(false);
      }
    },
    [token, filters],
  );

  useEffect(() => {
    loadAppointments(filters);
  }, [loadAppointments, filters]);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { appointment_date, appointment_time } = splitDateTimeLocal(
        newAppt.scheduled_at,
      );
      const payload = {
        doctor_id: Number(newAppt.doctor_id),
        appointment_date,
        appointment_time,
        ...(!isPatient ? { patient_id: Number(newAppt.patient_id) } : {}),
      };

      await appointmentsApi.create(payload, token);
      setNewAppt(INITIAL_FORM);
      await loadAppointments(filters);
    } catch (err) {
      setError(err?.message || "Failed to book appointment");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(record, formValues) {
    const id = record?.id ?? record?.appointment_id;
    setSubmitting(true);
    setError(null);
    try {
      const payload = Object.fromEntries(
        Object.entries(formValues).filter(
          ([, v]) => v !== "" && v !== undefined,
        ),
      );
      const { status, ...appointmentChanges } = payload;
      if (Object.keys(appointmentChanges).length) {
        await appointmentsApi.update(id, appointmentChanges, token);
      }
      if (status) await appointmentsApi.updateStatus(id, status, token);
      setEditingAppointment(null);
      await loadAppointments(filters);
    } catch (err) {
      setError(err?.message || "Failed to update appointment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Appointments">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Appointments</h1>
          <p className="mt-1 text-sm text-slate-600">
            Schedule, filter, and update clinical consultation appointments.
          </p>
        </div>

        {canCreate && (
          <form
            onSubmit={handleCreate}
            className={`grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-2 ${
              isPatient ? "lg:grid-cols-4" : "lg:grid-cols-5"
            } lg:items-end`}
          >
            {!isPatient && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Patient ID
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newAppt.patient_id}
                  onChange={(e) =>
                    setNewAppt((p) => ({ ...p, patient_id: e.target.value }))
                  }
                  placeholder="e.g. 1"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Doctor ID
              </label>
              <input
                type="number"
                min="1"
                required
                value={newAppt.doctor_id}
                onChange={(e) =>
                  setNewAppt((p) => ({ ...p, doctor_id: e.target.value }))
                }
                placeholder="e.g. 2"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={newAppt.scheduled_at}
                onChange={(e) =>
                  setNewAppt((p) => ({
                    ...p,
                    scheduled_at: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Reason
              </label>
              <input
                type="text"
                value={newAppt.reason}
                onChange={(e) =>
                  setNewAppt((p) => ({ ...p, reason: e.target.value }))
                }
                placeholder="Checkup"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Book
            </button>
          </form>
        )}

        <SearchFilterBar
          values={filters}
          fields={FILTER_FIELDS}
          searchPlaceholder="Search patient, doctor, or reason..."
          loading={loading}
          onChange={(name, value) =>
            setFilters((prev) => ({ ...prev, [name]: value }))
          }
          onSubmit={loadAppointments}
          onReset={() => setFilters({ q: "", status: "" })}
        />

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <RecordTable
          columns={COLUMNS}
          rows={appointments}
          loading={loading}
          canEdit={canEdit}
          onEdit={(row) => setEditingAppointment(row)}
          onResetFilters={() => setFilters({ q: "", status: "" })}
          emptyTitle="No appointments scheduled"
        />

        <EditRecordModal
          open={Boolean(editingAppointment)}
          title="Update Appointment"
          record={editingAppointment}
          fields={EDIT_FIELDS}
          submitting={submitting}
          onSave={handleUpdate}
          onClose={() => setEditingAppointment(null)}
        />
      </div>
    </AppShell>
  );
}
