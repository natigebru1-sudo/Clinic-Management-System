import { useState } from "react";
import AppShell from "../components/layout/appShell.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import EditProfileModal from "../components/common/editProfileModal.jsx";
import { useDirectory } from "../hooks/useDirectory.js";
import { useAuth } from "../context/authContext.jsx";

const COLUMNS = [
  {
    key: "full_name",
    label: "Receptionist",
    accessor: (r) => r?.full_name || r?.name,
  },
  {
    key: "desk",
    label: "Desk / Shift",
    accessor: (r) => r?.desk || r?.shift || r?.department,
  },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  {
    key: "status",
    label: "Status",
    type: "badge",
    accessor: (r) => r?.status || "active",
  },
];

const FILTER_FIELDS = [
  {
    name: "status",
    label: "Status",
    options: ["active", "inactive"],
  },
];

const EDIT_FIELDS = [
  { name: "full_name", label: "Full Name", type: "text", required: true },
  { name: "desk", label: "Desk / Shift", type: "text" },
  { name: "phone", label: "Phone", type: "tel" },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: ["active", "inactive"],
  },
];

export default function ReceptionistsPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole(["admin"]);

  const {
    records,
    filters,
    loading,
    submitting,
    error,
    search,
    resetFilters,
    updateRecord,
  } = useDirectory("receptionists", { q: "", status: "" });

  const [selectedReceptionist, setSelectedReceptionist] = useState(null);

  async function handleSave(record, changedPayload) {
    const id = record?.id ?? record?.receptionist_id ?? record?.user_id;
    await updateRecord(id, changedPayload);
    setSelectedReceptionist(null);
  }

  return (
    <AppShell title="Receptionists Directory">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Receptionists</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage front-desk staff directories and status assignments.
          </p>
        </div>

        <SearchFilterBar
          values={filters}
          fields={FILTER_FIELDS}
          searchPlaceholder="Search front-desk staff by name or email..."
          loading={loading}
          onChange={(name, value) => search({ [name]: value })}
          onSubmit={search}
          onReset={resetFilters}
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
          canEdit={canEdit}
          onEdit={(row) => setSelectedReceptionist(row)}
          onResetFilters={resetFilters}
          emptyTitle="No receptionists found"
        />

        <EditProfileModal
          open={Boolean(selectedReceptionist)}
          title="Edit Receptionist Profile"
          subtitle={selectedReceptionist?.email}
          profile={selectedReceptionist}
          fields={EDIT_FIELDS}
          submitting={submitting}
          onSave={handleSave}
          onClose={() => setSelectedReceptionist(null)}
        />
      </div>
    </AppShell>
  );
}
