import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import EditProfileModal from "../components/common/editProfileModal.jsx";
import { labOrdersApi } from "../api/clinicalApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

const statuses = ["pending", "in_progress", "completed", "cancelled"];
const columns = [
  { key: "lab_order_id", label: "Order #" },
  { key: "patient", label: "Patient", accessor: (r) => [r.patient_first_name, r.patient_last_name].filter(Boolean).join(" ") || r.patient_id },
  { key: "test_name", label: "Test" },
  { key: "doctor", label: "Doctor", accessor: (r) => [r.doctor_first_name, r.doctor_last_name].filter(Boolean).join(" ") || r.doctor_id },
  { key: "result", label: "Result", accessor: (r) => r.result || "Pending result" },
  { key: "status", label: "Status", type: "badge" },
];
const editFields = [
  { name: "test_name", label: "Test Name", type: "text", required: true },
  { name: "result", label: "Result", type: "textarea" },
  { name: "status", label: "Status", type: "select", options: statuses },
];

export default function LabOrdersPage() {
  const { token, role, hasRole } = useAuth();
  const canCreate = hasRole(["admin", "doctor"]);
  const canEdit = hasRole(["admin", "doctor", "lab_technician"]);
  const [orders, setOrders] = useState([]);
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [form, setForm] = useState({ patient_id: "", doctor_id: "", test_name: "" });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await labOrdersApi.list({}, token);
      const list = extractCollection(response);
      const q = filters.q.trim().toLowerCase();
      setOrders(list.filter((row) => {
        const statusMatch = !filters.status || row.status === filters.status;
        const text = `${row.lab_order_id} ${row.test_name} ${row.patient_id} ${row.patient_first_name || ""} ${row.patient_last_name || ""}`.toLowerCase();
        return statusMatch && (!q || text.includes(q));
      }));
    } catch (e) { setError(e.message || "Could not load lab orders"); }
    finally { setLoading(false); }
  }, [token, filters]);

  useEffect(() => { load(); }, [load]);

  async function create(event) {
    event.preventDefault();
    setSubmitting(true); setError(null);
    try {
      const payload = { patient_id: Number(form.patient_id), test_name: form.test_name };
      if (role !== "doctor") payload.doctor_id = Number(form.doctor_id);
      await labOrdersApi.create(payload, token);
      setForm({ patient_id: "", doctor_id: "", test_name: "" });
      await load();
    } catch (e) { setError(e.message || "Could not create lab order"); }
    finally { setSubmitting(false); }
  }

  async function update(row, changes) {
    setSubmitting(true); setError(null);
    try {
      await labOrdersApi.update(row.lab_order_id, changes, token);
      setSelected(null); await load();
    } catch (e) { setError(e.message || "Could not update lab order"); }
    finally { setSubmitting(false); }
  }

  return <AppShell title="Lab Orders"><div className="space-y-5">
    <div><h1 className="text-xl font-bold">Lab Orders</h1><p className="mt-1 text-sm text-slate-600">Track tests, results, and order status.</p></div>
    {canCreate && <form onSubmit={create} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="text-xs font-medium">Patient ID<input className="mt-1 w-full rounded-lg border p-2 text-sm" type="number" min="1" required value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} /></label>
      {role !== "doctor" && <label className="text-xs font-medium">Doctor ID<input className="mt-1 w-full rounded-lg border p-2 text-sm" type="number" min="1" required value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })} /></label>}
      <label className="text-xs font-medium">Test Name<input className="mt-1 w-full rounded-lg border p-2 text-sm" required value={form.test_name} onChange={(e) => setForm({ ...form, test_name: e.target.value })} /></label>
      <button disabled={submitting} className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"><Plus className="h-4 w-4" />Create Order</button>
    </form>}
    <SearchFilterBar values={filters} fields={[{ name: "status", label: "Status", options: statuses }]} searchPlaceholder="Search test, patient, or order ID..." loading={loading} onChange={(name, value) => setFilters((prev) => ({ ...prev, [name]: value }))} onSubmit={load} onReset={() => setFilters({ q: "", status: "" })} />
    {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    <RecordTable columns={columns} rows={orders} loading={loading} canEdit={canEdit} onEdit={setSelected} onResetFilters={() => setFilters({ q: "", status: "" })} emptyTitle="No lab orders found" />
    <EditProfileModal open={Boolean(selected)} title="Update Lab Order" profile={selected} fields={editFields} submitting={submitting} onSave={update} onClose={() => setSelected(null)} />
  </div></AppShell>;
}
