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
    label: "Doctor Name",
    accessor: (r) => [r?.first_name, r?.last_name].filter(Boolean).join(" "),
  },
  {
    key: "specialization",
    label: "Specialization",
    accessor: (r) => r?.specialization || r?.department,
  },
  { key: "email", label: "Email" },
  { key: "phone_number", label: "Phone" },
  {
    key: "is_active",
    label: "Account",
    type: "badge",
    accessor: (r) => r?.is_active ? "active" : "inactive",
  },
];

const FILTER_FIELDS = [
  {
    name: "specialization",
    label: "Specialization",
  },
];

const EDIT_FIELDS = [
  { name: "first_name", label: "First Name", type: "text", required: true },
  { name: "last_name", label: "Last Name", type: "text", required: true },
  { name: "specialization", label: "Specialization", type: "text" },
  { name: "phone_number", label: "Phone", type: "tel" },
];

export default function DoctorsPage() {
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
  } = useDirectory("doctors", { q: "", status: "" });

  const [selectedDoctor, setSelectedDoctor] = useState(null);

  function handleFilterChange(name, value) {
    search({ [name]: value });
  }

  async function handleSave(record, changedPayload) {
    const id = record?.id ?? record?.doctor_id ?? record?.user_id;
    await updateRecord(id, changedPayload);
    setSelectedDoctor(null);
  }

  return (
    <AppShell title="Doctors Directory">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Doctors</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search physicians by name, specialization, or availability status.
          </p>
        </div>

        <SearchFilterBar
          values={filters}
          fields={FILTER_FIELDS}
          searchPlaceholder="Search doctor name, specialization, or email..."
          loading={loading}
          onChange={handleFilterChange}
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
          onEdit={(row) => setSelectedDoctor(row)}
          onResetFilters={resetFilters}
          emptyTitle="No doctors found"
        />

        <EditProfileModal
          open={Boolean(selectedDoctor)}
          title="Edit Doctor Profile"
          subtitle={selectedDoctor?.email}
          profile={selectedDoctor}
          fields={EDIT_FIELDS}
          submitting={submitting}
          onSave={handleSave}
          onClose={() => setSelectedDoctor(null)}
        />
      </div>
    </AppShell>
  );
}
