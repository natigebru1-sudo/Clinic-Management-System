import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import EditProfileModal from "../components/common/editProfileModal.jsx";
import { prescriptionsApi } from "../api/clinicalApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

const statuses = ["pending", "dispensed", "cancelled"];
const columns = [
  { key: "prescription_id", label: "Prescription #" },
  { key: "patient", label: "Patient", accessor: (r) => [r.patient_first_name, r.patient_last_name].filter(Boolean).join(" ") || r.patient_id },
  { key: "medication_name", label: "Medication" },
  { key: "dosage", label: "Dosage" },
  { key: "status", label: "Status", type: "badge" },
];
const editFields = [
  { name: "medication_name", label: "Medication", type: "text", required: true },
  { name: "dosage", label: "Dosage", type: "text", required: true },
  { name: "instructions", label: "Instructions", type: "textarea" },
  { name: "status", label: "Status", type: "select", options: statuses },
];

export default function PrescriptionsPage() {
  const { token, role, hasRole } = useAuth();
  const canCreate = hasRole(["admin", "doctor"]);
  const canEdit = hasRole(["admin", "doctor", "pharmacist"]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [form, setForm] = useState({ patient_id: "", doctor_id: "", medication_name: "", dosage: "", instructions: "" });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true); setError(null);
    try {
      const response = await prescriptionsApi.list({}, token);
      const list = extractCollection(response);
      const q = filters.q.trim().toLowerCase();
      setPrescriptions(list.filter((row) => {
        const matchesStatus = !filters.status || row.status === filters.status;
        const text = `${row.prescription_id} ${row.medication_name} ${row.patient_id} ${row.patient_first_name || ""} ${row.patient_last_name || ""}`.toLowerCase();
        return matchesStatus && (!q || text.includes(q));
      }));
    } catch (e) { setError(e.message || "Could not load prescriptions"); }
    finally { setLoading(false); }
  }, [token, filters]);

  useEffect(() => { load(); }, [load]);

  async function create(event) {
    event.preventDefault(); setSubmitting(true); setError(null);
    try {
      const payload = { patient_id: Number(form.patient_id), medication_name: form.medication_name, dosage: form.dosage, instructions: form.instructions || null };
      if (role !== "doctor") payload.doctor_id = Number(form.doctor_id);
      await prescriptionsApi.create(payload, token);
      setForm({ patient_id: "", doctor_id: "", medication_name: "", dosage: "", instructions: "" });
      await load();
    } catch (e) { setError(e.message || "Could not create prescription"); }
    finally { setSubmitting(false); }
  }

  async function update(row, changes) {
    setSubmitting(true); setError(null);
    try {
      await prescriptionsApi.update(row.prescription_id, changes, token);
      setSelected(null); await load();
    } catch (e) { setError(e.message || "Could not update prescription"); }
    finally { setSubmitting(false); }
  }

  return <AppShell title="Prescriptions"><div className="space-y-5">
    <div><h1 className="text-xl font-bold">Prescriptions</h1><p className="mt-1 text-sm text-slate-600">Review medication orders and dispensing status.</p></div>
    {canCreate && <form onSubmit={create} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
      <label className="text-xs font-medium">Patient ID<input className="mt-1 w-full rounded-lg border p-2 text-sm" type="number" min="1" required value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} /></label>
      {role !== "doctor" && <label className="text-xs font-medium">Doctor ID<input className="mt-1 w-full rounded-lg border p-2 text-sm" type="number" min="1" required value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })} /></label>}
      <label className="text-xs font-medium">Medication<input className="mt-1 w-full rounded-lg border p-2 text-sm" required value={form.medication_name} onChange={(e) => setForm({ ...form, medication_name: e.target.value })} /></label>
      <label className="text-xs font-medium">Dosage<input className="mt-1 w-full rounded-lg border p-2 text-sm" required value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} /></label>
      <label className="text-xs font-medium">Instructions<textarea className="mt-1 w-full rounded-lg border p-2 text-sm" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></label>
      <button disabled={submitting} className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"><Plus className="h-4 w-4" />Create Prescription</button>
    </form>}
    <SearchFilterBar values={filters} fields={[{ name: "status", label: "Status", options: statuses }]} searchPlaceholder="Search medication, patient, or prescription ID..." loading={loading} onChange={(name, value) => setFilters((prev) => ({ ...prev, [name]: value }))} onSubmit={load} onReset={() => setFilters({ q: "", status: "" })} />
    {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    <RecordTable columns={columns} rows={prescriptions} loading={loading} canEdit={canEdit} onEdit={setSelected} onResetFilters={() => setFilters({ q: "", status: "" })} emptyTitle="No prescriptions found" />
    <EditProfileModal open={Boolean(selected)} title="Update Prescription" profile={selected} fields={editFields} submitting={submitting} onSave={update} onClose={() => setSelected(null)} />
  </div></AppShell>;
}
