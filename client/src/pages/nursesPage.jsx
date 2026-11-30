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
    label: "Nurse Name",
    accessor: (r) => r?.full_name || r?.name,
  },
  {
    key: "department",
    label: "Department / Ward",
    accessor: (r) => r?.department || r?.ward,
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
  { name: "department", label: "Department / Ward", type: "text" },
  { name: "phone", label: "Phone", type: "tel" },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: ["active", "inactive"],
  },
];

export default function NursesPage() {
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
  } = useDirectory("nurses", { q: "", status: "" });

  const [selectedNurse, setSelectedNurse] = useState(null);

  async function handleSave(record, changedPayload) {
    const id = record?.id ?? record?.nurse_id ?? record?.user_id;
    await updateRecord(id, changedPayload);
    setSelectedNurse(null);
  }

  return (
    <AppShell title="Nurses Directory">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Nurses</h1>
          <p className="mt-1 text-sm text-slate-600">
            View and filter nursing staff across wards and clinical departments.
          </p>
        </div>

        <SearchFilterBar
          values={filters}
          fields={FILTER_FIELDS}
          searchPlaceholder="Search nurse name, ward, or email..."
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
          onEdit={(row) => setSelectedNurse(row)}
          onResetFilters={resetFilters}
          emptyTitle="No nurses found"
        />

        <EditProfileModal
          open={Boolean(selectedNurse)}
          title="Edit Nurse Profile"
          subtitle={selectedNurse?.email}
          profile={selectedNurse}
          fields={EDIT_FIELDS}
          submitting={submitting}
          onSave={handleSave}
          onClose={() => setSelectedNurse(null)}
        />
      </div>
    </AppShell>
  );
}
