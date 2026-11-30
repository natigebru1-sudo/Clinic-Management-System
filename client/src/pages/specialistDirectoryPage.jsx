import { useState } from "react";
import AppShell from "../components/layout/appShell.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import EditProfileModal from "../components/common/editProfileModal.jsx";
import { useDirectory } from "../hooks/useDirectory.js";
import { useAuth } from "../context/authContext.jsx";

const CONFIG = {
  labTechnicians: {
    title: "Lab Technicians",
    singular: "Lab Technician",
    idField: "lab_technician_id",
    statusField: "availability_status",
    extraField: { name: "specialization", label: "Specialization", type: "text" },
    roles: ["admin", "doctor", "lab_technician"],
    editRoles: ["admin", "lab_technician"],
  },
  pharmacists: {
    title: "Pharmacists",
    singular: "Pharmacist",
    idField: "pharmacist_id",
    statusField: null,
    extraField: { name: "licence_number", label: "Licence Number", type: "text" },
    roles: ["admin", "doctor", "pharmacist"],
    editRoles: ["admin", "pharmacist"],
  },
};

export default function SpecialistDirectoryPage({ resourceName }) {
  const config = CONFIG[resourceName];
  const { hasRole } = useAuth();
  const canEdit = hasRole(config.editRoles);
  const [selected, setSelected] = useState(null);
  const { records, loading, submitting, error, filters, search, resetFilters, updateRecord } =
    useDirectory(resourceName, { q: "", status: "" });

  const columns = [
    { key: "name", label: "Name", accessor: (row) => [row.first_name, row.last_name].filter(Boolean).join(" ") },
    { key: "email", label: "Email" },
    { key: "phone_number", label: "Phone" },
    config.extraField.name === "specialization"
      ? { key: "specialization", label: "Specialization" }
      : { key: "licence_number", label: "Licence Number" },
    ...(config.statusField
      ? [{ key: config.statusField, label: "Availability", type: "badge" }]
      : []),
  ];
  const fields = [
    { name: "first_name", label: "First Name", type: "text", required: true },
    { name: "last_name", label: "Last Name", type: "text", required: true },
    { name: "phone_number", label: "Phone", type: "tel", required: true },
    config.extraField,
    ...(config.statusField
      ? [{ name: "availability_status", label: "Availability", type: "select", options: ["available", "unavailable"] }]
      : []),
  ];

  async function save(record, changes) {
    await updateRecord(record[config.idField], changes);
    setSelected(null);
  }

  return (
    <AppShell title={config.title}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{config.title}</h1>
          <p className="mt-1 text-sm text-slate-600">View {config.title.toLowerCase()} and update profile information.</p>
        </div>
        <SearchFilterBar
          values={filters}
          fields={config.statusField ? [{ name: config.statusField, label: "Availability", options: ["available", "unavailable"] }] : []}
          searchPlaceholder={`Search ${config.title.toLowerCase()}...`}
          loading={loading}
          onChange={(name, value) => search({ [name]: value })}
          onSubmit={search}
          onReset={resetFilters}
        />
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <RecordTable
          columns={columns}
          rows={records}
          loading={loading}
          canEdit={canEdit}
          onEdit={setSelected}
          onResetFilters={resetFilters}
          emptyTitle={`No ${config.title.toLowerCase()} found`}
        />
        <EditProfileModal
          open={Boolean(selected)}
          title={`Edit ${config.singular}`}
          profile={selected}
          fields={fields}
          submitting={submitting}
          onSave={save}
          onClose={() => setSelected(null)}
        />
      </div>
    </AppShell>
  );
}
