import { useState } from "react";
import { UserPlus } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import EditProfileModal from "../components/common/editProfileModal.jsx";
import RegisterPatientModal from "../components/common/RegisterPatientModal.jsx";
import { useDirectory } from "../hooks/useDirectory.js";
import { useAuth } from "../context/authContext.jsx";

const COLUMNS = [
  {
    key: "full_name",
    label: "Patient Name",
    accessor: (r) => r?.full_name || r?.name,
  },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "gender", label: "Gender", accessor: (r) => r?.gender || "—" },
  {
    key: "date_of_birth",
    label: "Date of Birth",
    accessor: (r) => r?.date_of_birth || r?.dob || "—",
  },
  {
    key: "status",
    label: "Status",
    type: "badge",
    accessor: (r) => r?.status || "active",
  },
];

const FILTER_FIELDS = [
  {
    name: "gender",
    label: "Gender",
    options: [
      { value: "female", label: "Female" },
      { value: "male", label: "Male" },
    ],
  },
  {
    name: "status",
    label: "Status",
    options: [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
    ],
  },
];

const EDIT_FIELDS = [
  { name: "full_name", label: "Full Name", type: "text", required: true },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "date_of_birth", label: "Date of Birth", type: "date" },
  {
    name: "gender",
    label: "Gender",
    type: "select",
    options: [
      { value: "", label: "Unspecified" },
      { value: "female", label: "Female" },
      { value: "male", label: "Male" },
    ],
  },
  { name: "address", label: "Address", type: "text", fullWidth: true },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: ["active", "inactive"],
  },
];

export default function PatientPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole(["admin", "receptionist"]);
  const canRegister = hasRole(["admin", "receptionist"]);

  const {
    records,
    filters,
    loading,
    submitting,
    error,
    search,
    resetFilters,
    updateRecord,
    refresh,
  } = useDirectory("patients", { q: "", gender: "", status: "" });

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [registerOpen, setRegisterOpen] = useState(false);

  async function handleSave(record, changedPayload) {
    const id = record?.id ?? record?.patient_id ?? record?.user_id;
    await updateRecord(id, changedPayload);
    setSelectedPatient(null);
  }

  return (
    <AppShell title="Patients Directory">
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Patients</h1>
            <p className="mt-1 text-sm text-slate-600">
              Search registered patients, inspect demographics, and update
              contact records.
            </p>
          </div>

          {canRegister && (
            <button
              type="button"
              onClick={() => setRegisterOpen(true)}
              className="inline-flex items-center gap-2 self-start rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700"
            >
              <UserPlus className="h-4 w-4" />
              Register Patient
            </button>
          )}
        </div>

        <SearchFilterBar
          values={filters}
          fields={FILTER_FIELDS}
          searchPlaceholder="Search patient name, email, or phone..."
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
          onEdit={(row) => setSelectedPatient(row)}
          onResetFilters={resetFilters}
          emptyTitle="No patients found"
        />

        <EditProfileModal
          open={Boolean(selectedPatient)}
          title="Edit Patient Profile"
          subtitle={selectedPatient?.email}
          profile={selectedPatient}
          fields={EDIT_FIELDS}
          submitting={submitting}
          onSave={handleSave}
          onClose={() => setSelectedPatient(null)}
        />

        <RegisterPatientModal
          open={registerOpen}
          onClose={() => setRegisterOpen(false)}
          onSuccess={() => refresh?.()}
        />
      </div>
    </AppShell>
  );
}
