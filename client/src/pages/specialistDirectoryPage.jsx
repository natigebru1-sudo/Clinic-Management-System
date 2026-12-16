import { useState } from "react";
import { Pencil } from "lucide-react";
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
  const { user, hasRole } = useAuth();
  const canEdit = hasRole(config.editRoles);
  const isOwnStaffProfile = (resourceName === "labTechnicians" && hasRole(["lab_technician"])) ||
    (resourceName === "pharmacists" && hasRole(["pharmacist"]));
  const [selected, setSelected] = useState(null);
  const { records, loading, submitting, error, filters, search, resetFilters, updateRecord } =
    useDirectory(resourceName, { q: "", status: "" });
  const ownProfile = records.find((record) => Number(record.user_id) === Number(user?.user_id));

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
    <AppShell title={isOwnStaffProfile ? "My Profile" : config.title}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{isOwnStaffProfile ? "My Profile" : config.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{isOwnStaffProfile ? `View and update your ${config.singular.toLowerCase()} profile.` : `View ${config.title.toLowerCase()} and update profile information.`}</p>
        </div>
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        {isOwnStaffProfile ? (
          loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading your profile...</div>
          ) : ownProfile ? (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{[ownProfile.first_name, ownProfile.last_name].filter(Boolean).join(" ")}</h2>
                  <p className="mt-1 text-sm text-slate-500">{ownProfile.email}</p>
                </div>
                {canEdit && <button type="button" onClick={() => setSelected(ownProfile)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><Pencil className="h-4 w-4" />Edit profile</button>}
              </div>
              <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div><dt className="text-xs font-medium text-slate-500">Phone</dt><dd className="mt-1 text-sm text-slate-900">{ownProfile.phone_number || "—"}</dd></div>
                <div><dt className="text-xs font-medium text-slate-500">{config.extraField.label}</dt><dd className="mt-1 text-sm text-slate-900">{ownProfile[config.extraField.name] || "—"}</dd></div>
                {config.statusField && <div><dt className="text-xs font-medium text-slate-500">Availability</dt><dd className="mt-1 text-sm capitalize text-slate-900">{ownProfile[config.statusField] || "—"}</dd></div>}
              </dl>
            </section>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Your {config.singular.toLowerCase()} profile could not be found.</div>
          )
        ) : (
          <>
            <SearchFilterBar
              values={filters}
              fields={config.statusField ? [{ name: config.statusField, label: "Availability", options: ["available", "unavailable"] }] : []}
              searchPlaceholder={`Search ${config.title.toLowerCase()}...`}
              loading={loading}
              onChange={(name, value) => search({ [name]: value })}
              onSubmit={search}
              onReset={resetFilters}
            />
            <RecordTable
              columns={columns}
              rows={records}
              loading={loading}
              canEdit={canEdit}
              onEdit={setSelected}
              onResetFilters={resetFilters}
              emptyTitle={`No ${config.title.toLowerCase()} found`}
            />
          </>
        )}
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
