import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, UserPlus } from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import {
  createPatientWithProfile,
  createStaffWithProfile,
} from "../api/authApi.js";
import { useAuth } from "../context/authContext.jsx";

export default function CreateAccountPage() {
  const { token } = useAuth();
  const [accountType, setAccountType] = useState("staff");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "doctor",
    phone: "",
    specialization: "",
    licence_number: "",
    department: "",
    date_of_birth: "",
    demographic_region: "",
  });

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const nameParts = form.full_name.trim().split(/\s+/);
      if (nameParts.length < 2) throw new Error("Enter both first and last name.");
      const first_name = nameParts[0];
      const last_name = nameParts.slice(1).join(" ");
      if (accountType === "staff") {
        await createStaffWithProfile(
          {
            first_name,
            last_name,
            email: form.email.trim(),
            password: form.password,
            role: form.role,
            phone_number: form.phone.trim() || undefined,
            specialization: form.specialization.trim() || undefined,
            department: form.department.trim() || undefined,
            licence_number: form.licence_number.trim() || undefined,
          },
          token,
        );
        setSuccessMessage(
          `Created ${form.role} account for ${form.full_name}.`,
        );
      } else {
        await createPatientWithProfile(
          {
            first_name,
            last_name,
            email: form.email.trim(),
            password: form.password,
            phone_number: form.phone.trim() || undefined,
            date_of_birth: form.date_of_birth || undefined,
            demographic_region: form.demographic_region.trim(),
          },
          token,
        );
        setSuccessMessage(
          `Created patient account and profile for ${form.full_name}.`,
        );
      }

      setForm((prev) => ({
        ...prev,
        full_name: "",
        email: "",
        password: "",
        phone: "",
        specialization: "",
        licence_number: "",
        department: "",
        date_of_birth: "",
        demographic_region: "",
      }));
    } catch (err) {
      setError(err?.message || "Failed to create account");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Create Account">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">
                  Create User Account
                </h1>
                <p className="text-xs text-slate-500">
                  Atomically provision credentials and a linked profile record
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setAccountType("staff")}
                className={`rounded-md px-3 py-1.5 transition ${
                  accountType === "staff"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Staff Account
              </button>
              <button
                type="button"
                onClick={() => setAccountType("patient")}
                className={`rounded-md px-3 py-1.5 transition ${
                  accountType === "patient"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Patient Account
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="account-full-name" className="mb-1 block text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  id="account-full-name"
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => updateField("full_name", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="account-email" className="mb-1 block text-xs font-medium text-slate-700">
                  Email
                </label>
                <input
                  id="account-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="account-password" className="mb-1 block text-xs font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="account-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="account-phone" className="mb-1 block text-xs font-medium text-slate-700">
                  Phone
                </label>
                <input
                  id="account-phone"
                  type="tel"
                  required={accountType === "staff" && form.role !== "admin"}
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {accountType === "staff" ? (
                <>
                  <div>
                    <label htmlFor="staff-role" className="mb-1 block text-xs font-medium text-slate-700">
                      Staff Role
                    </label>
                    <select
                      id="staff-role"
                      value={form.role}
                      onChange={(e) => updateField("role", e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="doctor">Doctor</option>
                      <option value="nurse">Nurse</option>
                      <option value="receptionist">Receptionist</option>
                      <option value="lab_technician">Lab Technician</option>
                      <option value="pharmacist">Pharmacist</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  {form.role === "doctor" || form.role === "lab_technician" ? (
                    <div>
                      <label htmlFor="staff-specialization" className="mb-1 block text-xs font-medium text-slate-700">
                        Specialization
                      </label>
                      <input
                        id="staff-specialization"
                        type="text"
                        required
                        value={form.specialization}
                        onChange={(e) => updateField("specialization", e.target.value)}
                        placeholder={form.role === "lab_technician" ? "Clinical laboratory" : "Cardiology"}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  ) : form.role === "pharmacist" ? (
                    <div>
                      <label htmlFor="staff-licence-number" className="mb-1 block text-xs font-medium text-slate-700">
                        Licence Number
                      </label>
                      <input
                        id="staff-licence-number"
                        type="text"
                        required
                        value={form.licence_number}
                        onChange={(e) => updateField("licence_number", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  ) : form.role !== "receptionist" ? (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Department
                      </label>
                      <input
                        type="text"
                        value={form.department}
                        onChange={(e) => updateField("department", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  ) : null}

                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={form.date_of_birth}
                      onChange={(e) =>
                        updateField("date_of_birth", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Demographic Region
                    </label>
                    <input
                      type="text"
                      required
                      value={form.demographic_region}
                      onChange={(e) => updateField("demographic_region", e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Account"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
