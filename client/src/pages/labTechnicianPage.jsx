import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, FlaskConical, Play, Search } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import { labOrdersApi } from "../api/clinicalApi.js";
import { labTechniciansApi } from "../api/directoryApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

const fieldClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100";

export default function LabTechnicianPage() {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [technicianId, setTechnicianId] = useState(null);
  const [reports, setReports] = useState({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await labOrdersApi.list({}, token);
      setOrders(extractCollection(response));
      try {
        const technicians = await labTechniciansApi.list({}, token);
        const ownProfile = extractCollection(technicians).find((item) => Number(item.user_id) === Number(user?.user_id));
        setTechnicianId(ownProfile?.lab_technician_id ?? null);
      } catch { setTechnicianId(null); }
    } catch (e) {
      setError(e.message || "Could not load tests");
    } finally {
      setLoading(false);
    }
  }, [token, user?.user_id]);

  useEffect(() => { load(); }, [load]);

  const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");
  const workOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return orders.filter((order) => {
      const isOpen = order.status === "pending" || order.status === "in_progress";
      const isAvailable = !order.lab_technician_id || Number(order.lab_technician_id) === Number(technicianId);
      const searchable = `${order.lab_order_id} ${order.test_name} ${order.patient_first_name || ""} ${order.patient_last_name || ""} ${order.doctor_first_name || ""} ${order.doctor_last_name || ""}`.toLowerCase();
      return isOpen && isAvailable && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [orders, query, technicianId]);

  async function startTest(order) {
    setSavingId(order.lab_order_id); setError(""); setNotice("");
    try {
      await labOrdersApi.update(order.lab_order_id, { status: "in_progress" }, token);
      setNotice(`Test #${order.lab_order_id} is now in progress.`);
      await load();
    } catch (e) { setError(e.message || "Could not start this test"); }
    finally { setSavingId(null); }
  }

  async function submitReport(event, order) {
    event.preventDefault();
    const result = (reports[order.lab_order_id] || "").trim();
    if (!result) return;
    setSavingId(order.lab_order_id); setError(""); setNotice("");
    try {
      await labOrdersApi.update(order.lab_order_id, { result, status: "completed" }, token);
      setReports((current) => { const next = { ...current }; delete next[order.lab_order_id]; return next; });
      setNotice(`Report for test #${order.lab_order_id} was sent.`);
      await load();
    } catch (e) { setError(e.message || "Could not send the report"); }
    finally { setSavingId(null); }
  }

  const pendingCount = workOrders.filter((order) => order.status === "pending").length;
  const activeCount = workOrders.length - pendingCount;

  return <AppShell title="Lab Technician Workspace">
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-sky-700 to-cyan-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-sm font-medium text-sky-100">Laboratory workspace</p><h1 className="mt-1 text-2xl font-bold">{displayName ? `Hello, ${displayName}` : "Your tests"}</h1><p className="mt-2 max-w-xl text-sm text-sky-50">Review available tests, record the findings, and send completed reports to the care team.</p></div>
        <div className="flex gap-3">
          <div className="min-w-24 rounded-xl bg-white/15 px-4 py-3"><p className="text-2xl font-bold">{pendingCount}</p><p className="text-xs text-sky-100">To start</p></div>
          <div className="min-w-24 rounded-xl bg-white/15 px-4 py-3"><p className="text-2xl font-bold">{activeCount}</p><p className="text-xs text-sky-100">In progress</p></div>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold">Open tests</h2><p className="mt-1 text-sm text-slate-500">Unassigned tests and tests assigned to you appear here.</p></div><label className="relative block sm:w-80"><Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400"/><input className={`${fieldClass} pl-9`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by patient, test, or ID" aria-label="Search tests"/></label></div>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      {loading ? <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Loading tests…</div> : workOrders.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><FlaskConical className="mx-auto h-8 w-8 text-slate-400"/><h3 className="mt-3 font-semibold">No open tests</h3><p className="mt-1 text-sm text-slate-500">New tests will show up here when they are ready for the lab.</p></div> :
        <div className="grid gap-4 xl:grid-cols-2">{workOrders.map((order) => {
          const patient = [order.patient_first_name, order.patient_last_name].filter(Boolean).join(" ") || `Patient #${order.patient_id}`;
          const doctor = [order.doctor_first_name, order.doctor_last_name].filter(Boolean).join(" ");
          const busy = savingId === order.lab_order_id;
          return <article key={order.lab_order_id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold tracking-wide text-sky-700 uppercase">Test #{order.lab_order_id}</p><h3 className="mt-1 text-lg font-semibold">{order.test_name}</h3></div><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${order.status === "in_progress" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>{order.status === "in_progress" ? "In progress" : "Pending"}</span></div>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm"><div><p className="text-xs text-slate-500">Patient</p><p className="mt-0.5 font-medium">{patient}</p></div><div><p className="text-xs text-slate-500">Ordered by</p><p className="mt-0.5 font-medium">{doctor || `Doctor #${order.doctor_id}`}</p></div>{order.created_at && <div className="col-span-2"><p className="text-xs text-slate-500">Ordered</p><p className="mt-0.5 font-medium">{new Date(order.created_at).toLocaleDateString()}</p></div>}</div>
            {order.status === "pending" ? <button type="button" onClick={() => startTest(order)} disabled={busy} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50"><Play className="h-4 w-4"/> {busy ? "Starting…" : "Start test"}</button> : <form onSubmit={(event) => submitReport(event, order)} className="mt-4 space-y-3"><label className="block text-sm font-medium">Test findings<textarea className={`${fieldClass} mt-1 min-h-24 resize-y`} required value={reports[order.lab_order_id] || ""} onChange={(event) => setReports((current) => ({ ...current, [order.lab_order_id]: event.target.value }))} placeholder="Enter the test results and relevant observations…"/></label><div className="flex justify-end"><button type="submit" disabled={busy || !(reports[order.lab_order_id] || "").trim()} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><Check className="h-4 w-4"/>{busy ? "Sending…" : "Send report"}</button></div></form>}
          </article>;
        })}</div>}
    </div>
  </AppShell>;
}
