import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Pill, Search } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import { prescriptionsApi } from "../api/clinicalApi.js";
import { pharmacistsApi } from "../api/directoryApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

export default function PharmacistPage() {
  const { token, user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [pharmacistId, setPharmacistId] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [dispensingId, setDispensingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await prescriptionsApi.list({}, token);
      setPrescriptions(extractCollection(response));
      try {
        const directory = await pharmacistsApi.list({}, token);
        const ownProfile = extractCollection(directory).find((item) => Number(item.user_id) === Number(user?.user_id));
        setPharmacistId(ownProfile?.pharmacist_id ?? null);
      } catch { setPharmacistId(null); }
    } catch (e) {
      setError(e.message || "Could not load prescriptions");
    } finally {
      setLoading(false);
    }
  }, [token, user?.user_id]);

  useEffect(() => { load(); }, [load]);

  const pending = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return prescriptions.filter((prescription) => {
      const available = !prescription.pharmacist_id || Number(prescription.pharmacist_id) === Number(pharmacistId);
      const searchable = `${prescription.prescription_id} ${prescription.medication_name} ${prescription.patient_first_name || ""} ${prescription.patient_last_name || ""} ${prescription.doctor_first_name || ""} ${prescription.doctor_last_name || ""}`.toLowerCase();
      return prescription.status === "pending" && available && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [prescriptions, pharmacistId, query]);

  async function dispense(prescription) {
    setDispensingId(prescription.prescription_id);
    setError(""); setNotice("");
    try {
      await prescriptionsApi.update(prescription.prescription_id, { status: "dispensed" }, token);
      setNotice(`Prescription #${prescription.prescription_id} was marked dispensed.`);
      await load();
    } catch (e) {
      setError(e.message || "Could not dispense this prescription");
    } finally {
      setDispensingId(null);
    }
  }

  const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");

  return <AppShell title="Pharmacist Workspace">
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-violet-700 to-fuchsia-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-sm font-medium text-violet-100">Pharmacy workspace</p><h1 className="mt-1 text-2xl font-bold">{displayName ? `Hello, ${displayName}` : "Your prescriptions"}</h1><p className="mt-2 max-w-xl text-sm text-violet-50">Review prescriptions, confirm medication and dosage, and record when each order has been dispensed.</p></div>
        <div className="min-w-24 rounded-xl bg-white/15 px-4 py-3"><p className="text-2xl font-bold">{pending.length}</p><p className="text-xs text-violet-100">To dispense</p></div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold">Pending prescriptions</h2><p className="mt-1 text-sm text-slate-500">Unassigned prescriptions and prescriptions assigned to you appear here.</p></div><label className="relative block sm:w-80"><Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400"/><input className={`${inputClass} pl-9`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search medication, patient, or ID" aria-label="Search prescriptions"/></label></div>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      {loading ? <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Loading prescriptions…</div> : pending.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><Pill className="mx-auto h-8 w-8 text-slate-400"/><h3 className="mt-3 font-semibold">No pending prescriptions</h3><p className="mt-1 text-sm text-slate-500">New prescriptions will show up here when they are ready to dispense.</p></div> : <div className="grid gap-4 xl:grid-cols-2">{pending.map((prescription) => {
        const patient = [prescription.patient_first_name, prescription.patient_last_name].filter(Boolean).join(" ") || `Patient #${prescription.patient_id}`;
        const doctor = [prescription.doctor_first_name, prescription.doctor_last_name].filter(Boolean).join(" ");
        const busy = dispensingId === prescription.prescription_id;
        return <article key={prescription.prescription_id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold tracking-wide text-violet-700 uppercase">Prescription #{prescription.prescription_id}</p><h3 className="mt-1 text-lg font-semibold">{prescription.medication_name}</h3></div><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">Pending</span></div>
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm"><div><p className="text-xs text-slate-500">Patient</p><p className="mt-0.5 font-medium">{patient}</p></div><div><p className="text-xs text-slate-500">Prescribed by</p><p className="mt-0.5 font-medium">{doctor || `Doctor #${prescription.doctor_id}`}</p></div><div className="col-span-2"><p className="text-xs text-slate-500">Dosage</p><p className="mt-0.5 font-medium">{prescription.dosage}</p></div>{prescription.instructions && <div className="col-span-2"><p className="text-xs text-slate-500">Instructions</p><p className="mt-0.5">{prescription.instructions}</p></div>}{prescription.created_at && <div className="col-span-2"><p className="text-xs text-slate-500">Ordered</p><p className="mt-0.5 font-medium">{new Date(prescription.created_at).toLocaleDateString()}</p></div>}</div>
          <div className="mt-4 flex justify-end"><button type="button" onClick={() => dispense(prescription)} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"><Check className="h-4 w-4"/>{busy ? "Saving…" : "Mark dispensed"}</button></div>
        </article>;
      })}</div>}
    </div>
  </AppShell>;
}
