import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Plus, UserPlus } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import EditProfileModal from "../components/common/editProfileModal.jsx";
import { servicesApi } from "../api/clinicalApi.js";
import { useAuth } from "../context/authContext.jsx";

const SERVICE_COLUMNS = [
  { key: "name", label: "Service Name" },
  { key: "department", label: "Department" },
  {
    key: "fee",
    label: "Fee",
    render: (row) => {
      const amount = row?.fee ?? row?.price ?? row?.cost;
      return amount !== undefined && amount !== null
        ? `$${Number(amount).toFixed(2)}`
        : "—";
    },
  },
  { key: "status", label: "Status", type: "badge" },
];

const SERVICE_FIELDS = [
  { name: "name", label: "Service Name", type: "text", required: true },
  { name: "department", label: "Department", type: "text" },
  { name: "fee", label: "Fee", type: "number", required: true },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: ["active", "inactive"],
  },
];

export default function AdminPage() {
  const { token } = useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [newService, setNewService] = useState({
    name: "",
    department: "",
    fee: "",
    status: "active",
  });
  const [editingService, setEditingService] = useState(null);

  const loadServices = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await servicesApi.list({}, token);
      const list = Array.isArray(res) ? res : res?.data || res?.items || [];
      setServices(list);
    } catch (err) {
      setError(err?.message || "Failed to load clinic services");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  async function handleCreateService(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await servicesApi.create(
        {
          ...newService,
          fee: Number(newService.fee),
        },
        token,
      );
      setNewService({ name: "", department: "", fee: "", status: "active" });
      await loadServices();
    } catch (err) {
      setError(err?.message || "Failed to add service");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveService(row, changedPayload) {
    const id = row?.id ?? row?.service_id;
    setSubmitting(true);
    setError(null);
    try {
      await servicesApi.update(id, changedPayload, token);
      setEditingService(null);
      await loadServices();
    } catch (err) {
      setError(err?.message || "Failed to update service");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Administration Console">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Admin Console</h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage clinic service pricing, onboard staff/patient accounts, and
              audit directories.
            </p>
          </div>

          <Link
            to="/create-account"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700"
          >
            <UserPlus className="h-4 w-4" />
            Create Staff / Patient Account
          </Link>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreateService}
          className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Service Name
            </label>
            <input
              type="text"
              required
              value={newService.name}
              onChange={(e) =>
                setNewService((p) => ({ ...p, name: e.target.value }))
              }
              placeholder="General Consultation"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Department
            </label>
            <input
              type="text"
              value={newService.department}
              onChange={(e) =>
                setNewService((p) => ({ ...p, department: e.target.value }))
              }
              placeholder="Outpatient"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Fee
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={newService.fee}
              onChange={(e) =>
                setNewService((p) => ({ ...p, fee: e.target.value }))
              }
              placeholder="25.00"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Status
            </label>
            <select
              value={newService.status}
              onChange={(e) =>
                setNewService((p) => ({ ...p, status: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Service
          </button>
        </form>

        <RecordTable
          columns={SERVICE_COLUMNS}
          rows={services}
          loading={loading}
          canEdit={true}
          onEdit={(row) => setEditingService(row)}
          emptyTitle="No clinic services configured"
          emptyDescription="Add your first billable service above."
        />

        <EditProfileModal
          open={Boolean(editingService)}
          title="Edit Clinic Service"
          profile={editingService}
          fields={SERVICE_FIELDS}
          submitting={submitting}
          error={error}
          onSave={handleSaveService}
          onClose={() => setEditingService(null)}
        />
      </div>
    </AppShell>
  );
}
