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
    accessor: (r) => [r?.first_name, r?.last_name].filter(Boolean).join(" "),
  },
  {
    key: "phone_number",
    label: "Phone",
  },
  { key: "email", label: "Email" },
  {
    key: "is_active",
    label: "Account",
    type: "badge",
    accessor: (r) => r?.is_active ? "active" : "inactive",
  },
];

const EDIT_FIELDS = [
  { name: "first_name", label: "First Name", type: "text", required: true },
  { name: "last_name", label: "Last Name", type: "text", required: true },
  { name: "phone_number", label: "Phone", type: "tel" },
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
