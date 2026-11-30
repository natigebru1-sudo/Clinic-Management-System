import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import EditRecordModal from "../components/common/editProfileModal.jsx";
import { medicalRecordsApi } from "../api/clinicalApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

const COLUMNS = [
  {
    key: "patient_name",
    label: "Patient",
    accessor: (r) => r?.patient_name || r?.patient_id,
  },
  {
    key: "diagnosis",
    label: "Diagnosis",
    accessor: (r) => r?.diagnosis || r?.title,
  },
  {
    key: "notes",
    label: "Clinical Notes",
    accessor: (r) => r?.treatment,
  },
  {
    key: "visit_date",
    label: "Visit Date",
    accessor: (r) => r?.visit_date || r?.created_at,
  },
];

const EDIT_FIELDS = [
  { name: "diagnosis", label: "Diagnosis", type: "text", required: true },
  { name: "treatment", label: "Clinical Notes", type: "text", required: true },
];

export default function ClinicalRecordsPage() {
  const { token, hasRole } = useAuth();
  const canWrite = hasRole(["admin", "doctor"]);

  const [records, setRecords] = useState([]);
  const [filters, setFilters] = useState({ q: "" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [editingRecord, setEditingRecord] = useState(null);
  const [newRecord, setNewRecord] = useState({
    patient_id: "",
    doctor_id: "",
    visit_date: new Date().toISOString().slice(0, 10),
    diagnosis: "",
    treatment: "",
  });

  const loadRecords = useCallback(
    async (activeFilters = filters) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const list = extractCollection(await medicalRecordsApi.list({}, token));
        const query = String(activeFilters?.q || "").trim().toLowerCase();
        setRecords(list.filter((row) => !query ||
          `${row.diagnosis || ""} ${row.treatment || ""} ${row.patient_first_name || ""} ${row.patient_last_name || ""} ${row.patient_id}`.toLowerCase().includes(query)));
      } catch (err) {
        setError(err?.message || "Failed to load medical records");
      } finally {
        setLoading(false);
      }
    },
    [token, filters],
  );

  useEffect(() => {
    loadRecords(filters);
  }, [loadRecords, filters]);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await medicalRecordsApi.create({
        ...newRecord,
        patient_id: Number(newRecord.patient_id),
        doctor_id: Number(newRecord.doctor_id),
      }, token);
      setNewRecord({ patient_id: "", doctor_id: "", visit_date: new Date().toISOString().slice(0, 10), diagnosis: "", treatment: "" });
      await loadRecords(filters);
    } catch (err) {
      setError(err?.message || "Failed to create medical record");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(row, formValues) {
    const id = row?.id ?? row?.record_id ?? row?.medical_record_id;
    setSubmitting(true);
    setError(null);
    try {
      await medicalRecordsApi.update(id, formValues, token);
      setEditingRecord(null);
      await loadRecords(filters);
    } catch (err) {
      setError(err?.message || "Failed to update medical record");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Clinical Records">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Clinical Records</h1>
          <p className="mt-1 text-sm text-slate-600">
            Patient diagnoses, treatment notes, and clinical encounter
            documentation.
          </p>
        </div>

        {canWrite && (
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Patient ID
              </label>
              <input
                type="text"
                required
                value={newRecord.patient_id}
                onChange={(e) =>
                  setNewRecord((p) => ({ ...p, patient_id: e.target.value }))
                }
                placeholder="Patient ID"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Doctor ID</label>
              <input type="number" min="1" required value={newRecord.doctor_id}
                onChange={(e) => setNewRecord((p) => ({ ...p, doctor_id: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Visit Date</label>
              <input type="date" required value={newRecord.visit_date}
                onChange={(e) => setNewRecord((p) => ({ ...p, visit_date: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Diagnosis
              </label>
              <input
                type="text"
                required
                value={newRecord.diagnosis}
                onChange={(e) =>
                  setNewRecord((p) => ({ ...p, diagnosis: e.target.value }))
                }
                placeholder="Diagnosis"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Treatment
              </label>
              <input
                type="text"
                value={newRecord.treatment}
                onChange={(e) =>
                  setNewRecord((p) => ({ ...p, treatment: e.target.value }))
                }
                placeholder="Notes or instructions"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add Record
            </button>
          </form>
        )}

        <SearchFilterBar
          values={filters}
          searchPlaceholder="Search diagnosis, notes, or patient..."
          loading={loading}
          onChange={(name, value) =>
            setFilters((prev) => ({ ...prev, [name]: value }))
          }
          onSubmit={loadRecords}
          onReset={() => setFilters({ q: "" })}
        />

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <RecordTable
          columns={COLUMNS}
          rows={records}
          loading={loading}
          canEdit={canWrite}
          onEdit={(row) => setEditingRecord(row)}
          onResetFilters={() => setFilters({ q: "" })}
          emptyTitle="No clinical records found"
        />

        <EditRecordModal
          open={Boolean(editingRecord)}
          title="Edit Clinical Record"
          record={editingRecord}
          fields={EDIT_FIELDS}
          submitting={submitting}
          onSave={handleUpdate}
          onClose={() => setEditingRecord(null)}
        />
      </div>
    </AppShell>
  );
}
