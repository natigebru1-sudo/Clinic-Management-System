import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, ClipboardCheck, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import { nurseAssignmentsApi } from "../api/clinicalApi.js";
import { useAuth } from "../context/authContext.jsx";

const STATUSES = ["assigned", "in_progress", "completed", "cancelled"];
const INPUT_CLASS = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100";
const EMPTY_FORM = {
  patient_id: "",
  nurse_id: "",
  doctor_id: "",
  appointment_id: "",
  prescription_id: "",
  care_notes: "",
  status: "assigned",
};

function personName(firstName, lastName, id, role) {
  const name = [firstName, lastName].filter(Boolean).join(" ");
  return name || `${role} #${id}`;
}

function statusLabel(status) {
  return String(status || "assigned").replaceAll("_", " ");
}

export default function NurseAssignmentsPage() {
  const { token, hasRole } = useAuth();
  const canManage = hasRole(["admin", "doctor"]);
  const isNurse = hasRole(["nurse"]);

  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [statusValues, setStatusValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAssignments = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await nurseAssignmentsApi.list({}, token);
      const items = Array.isArray(response?.assignments) ? response.assignments : [];
      setAssignments(items);
      setStatusValues(Object.fromEntries(items.map((item) => [item.assignment_id, item.status])));
    } catch (requestError) {
      setError(requestError?.message || "Could not load nurse assignments.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const visibleAssignments = useMemo(() => {
    const searchText = query.trim().toLowerCase();
    return assignments.filter((item) => {
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const searchable = [
        item.assignment_id,
        item.patient_id,
        item.patient_first_name,
        item.patient_last_name,
        item.nurse_id,
        item.nurse_first_name,
        item.nurse_last_name,
        item.doctor_id,
        item.care_notes,
        item.prescription_id,
        item.appointment_id,
      ].join(" ").toLowerCase();
      return matchesStatus && (!searchText || searchable.includes(searchText));
    });
  }, [assignments, query, statusFilter]);

  function startEdit(item) {
    setEditing(item);
    setForm({
      patient_id: String(item.patient_id),
      nurse_id: String(item.nurse_id),
      doctor_id: item.doctor_id ? String(item.doctor_id) : "",
      appointment_id: item.appointment_id ? String(item.appointment_id) : "",
      prescription_id: item.prescription_id ? String(item.prescription_id) : "",
      care_notes: item.care_notes || "",
      status: item.status || "assigned",
    });
    setError("");
    setNotice("");
  }

  function cancelEdit() {
    setEditing(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    const payload = {
      patient_id: Number(form.patient_id),
      nurse_id: Number(form.nurse_id),
      appointment_id: form.appointment_id ? Number(form.appointment_id) : null,
      prescription_id: form.prescription_id ? Number(form.prescription_id) : null,
      care_notes: form.care_notes.trim() || null,
    };
    if (hasRole(["admin"]) || (editing && hasRole(["doctor"]))) {
      payload.doctor_id = form.doctor_id ? Number(form.doctor_id) : null;
    }
    if (editing) payload.status = form.status;

    try {
      if (editing) {
        await nurseAssignmentsApi.update(editing.assignment_id, payload, token);
        setNotice(`Assignment #${editing.assignment_id} updated.`);
      } else {
        await nurseAssignmentsApi.create(payload, token);
        setNotice("Nurse assignment created.");
      }
      cancelEdit();
      await loadAssignments();
    } catch (requestError) {
      setError(requestError?.message || "Could not save the assignment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateAssignmentStatus(item) {
    const status = statusValues[item.assignment_id] || item.status;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await nurseAssignmentsApi.updateStatus(item.assignment_id, { status }, token);
      setNotice(`Assignment #${item.assignment_id} marked ${statusLabel(status)}.`);
      await loadAssignments();
    } catch (requestError) {
      setError(requestError?.message || "Could not update assignment status.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteAssignment(item) {
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await nurseAssignmentsApi.delete(item.assignment_id, token);
      setNotice(`Assignment #${item.assignment_id} deleted.`);
      if (editing?.assignment_id === item.assignment_id) cancelEdit();
      await loadAssignments();
    } catch (requestError) {
      setError(requestError?.message || "Could not delete the assignment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Nurse Assignments">
      <div className="space-y-5">
        <header className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Nurse Assignments</h1>
            <p className="mt-1 text-sm text-slate-600">
              {isNurse
                ? "Review your assigned patient care tasks and update their progress."
                : "Assign nurses to patients and track care tasks separately from pharmacy dispensing."}
            </p>
          </div>
        </header>

        {canManage && (
          <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-900">{editing ? `Edit Assignment #${editing.assignment_id}` : "Assign a Nurse"}</h2>
              {editing && <button type="button" onClick={cancelEdit} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"><X className="h-4 w-4" />Cancel</button>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-medium text-slate-700">Patient ID
                <input className={`${INPUT_CLASS} mt-1`} type="number" min="1" required value={form.patient_id} onChange={(event) => setForm({ ...form, patient_id: event.target.value })} />
              </label>
              <label className="text-xs font-medium text-slate-700">Nurse ID
                <input className={`${INPUT_CLASS} mt-1`} type="number" min="1" required value={form.nurse_id} onChange={(event) => setForm({ ...form, nurse_id: event.target.value })} />
              </label>
              {hasRole(["admin"]) && <label className="text-xs font-medium text-slate-700">Doctor ID (optional)
                <input className={`${INPUT_CLASS} mt-1`} type="number" min="1" value={form.doctor_id} onChange={(event) => setForm({ ...form, doctor_id: event.target.value })} />
              </label>}
              <label className="text-xs font-medium text-slate-700">Appointment ID (optional)
                <input className={`${INPUT_CLASS} mt-1`} type="number" min="1" value={form.appointment_id} onChange={(event) => setForm({ ...form, appointment_id: event.target.value })} />
              </label>
              <label className="text-xs font-medium text-slate-700">Prescription ID (optional)
                <input className={`${INPUT_CLASS} mt-1`} type="number" min="1" value={form.prescription_id} onChange={(event) => setForm({ ...form, prescription_id: event.target.value })} />
              </label>
              {editing && <label className="text-xs font-medium text-slate-700">Status
                <select className={`${INPUT_CLASS} mt-1 capitalize`} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  {STATUSES.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                </select>
              </label>}
              <label className="text-xs font-medium text-slate-700 sm:col-span-2 lg:col-span-3">Care notes
                <textarea className={`${INPUT_CLASS} mt-1 min-h-20 resize-y`} maxLength={5000} value={form.care_notes} onChange={(event) => setForm({ ...form, care_notes: event.target.value })} placeholder="Optional care or medication-administration instructions" />
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50">
                {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {submitting ? "Saving..." : editing ? "Save changes" : "Create assignment"}
              </button>
            </div>
          </form>
        )}

        {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-semibold text-slate-900">Assignment Records</h2><p className="mt-1 text-sm text-slate-500">Care tasks and administration progress.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block sm:w-72">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input className={`${INPUT_CLASS} pl-9`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search patient, nurse, or notes" aria-label="Search assignments" />
              </label>
              <select className={`${INPUT_CLASS} sm:w-44`} aria-label="Filter assignments by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="">All statuses</option>
                {STATUSES.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
              </select>
            </div>
          </div>

          {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading assignments...</p> : visibleAssignments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center text-sm text-slate-500">No nurse assignments found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[1050px] w-full text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="px-3 py-3 font-medium">Patient</th><th className="px-3 py-3 font-medium">Nurse</th><th className="px-3 py-3 font-medium">Doctor</th><th className="px-3 py-3 font-medium">Care notes</th><th className="px-3 py-3 font-medium">Linked records</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 font-medium">Administered</th><th className="px-3 py-3 font-medium">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleAssignments.map((item) => (
                    <tr key={item.assignment_id} className="align-top">
                      <td className="px-3 py-3"><span className="font-medium text-slate-900">{personName(item.patient_first_name, item.patient_last_name, item.patient_id, "Patient")}</span><span className="block text-xs text-slate-500">ID {item.patient_id}</span></td>
                      <td className="px-3 py-3">{personName(item.nurse_first_name, item.nurse_last_name, item.nurse_id, "Nurse")}</td>
                      <td className="px-3 py-3">{item.doctor_id ? personName(item.doctor_first_name, item.doctor_last_name, item.doctor_id, "Doctor") : "—"}</td>
                      <td className="max-w-64 whitespace-pre-wrap px-3 py-3 text-slate-600">{item.care_notes || "—"}</td>
                      <td className="px-3 py-3 text-xs text-slate-600">{item.appointment_id && <span className="block">Appointment #{item.appointment_id}</span>}{item.prescription_id && <span className="block">Prescription #{item.prescription_id}</span>}{!item.appointment_id && !item.prescription_id && "—"}</td>
                      <td className="px-3 py-3"><span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium capitalize text-sky-800">{statusLabel(item.status)}</span></td>
                      <td className="px-3 py-3 text-xs text-slate-600">{item.administered_at ? new Date(item.administered_at).toLocaleString() : "—"}</td>
                      <td className="px-3 py-3">
                        {canManage ? <div className="flex gap-2"><button type="button" onClick={() => startEdit(item)} aria-label={`Edit assignment ${item.assignment_id}`} className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => deleteAssignment(item)} disabled={submitting} aria-label={`Delete assignment ${item.assignment_id}`} className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div> : isNurse ? <div className="flex min-w-48 items-center gap-2"><select aria-label={`Status for assignment ${item.assignment_id}`} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs capitalize" value={statusValues[item.assignment_id] || item.status} onChange={(event) => setStatusValues({ ...statusValues, [item.assignment_id]: event.target.value })}>{STATUSES.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</select><button type="button" onClick={() => updateAssignmentStatus(item)} disabled={submitting || (statusValues[item.assignment_id] || item.status) === item.status} aria-label={`Save status for assignment ${item.assignment_id}`} className="rounded-md bg-sky-700 p-1.5 text-white hover:bg-sky-800 disabled:opacity-50"><Check className="h-4 w-4" /></button></div> : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
