import { useState } from "react";
import { CheckCircle2, UserPlus } from "lucide-react";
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

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "doctor",
    phone: "",
    specialization: "",
    department: "",
    date_of_birth: "",
    gender: "",
    address: "",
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
      if (accountType === "staff") {
        await createStaffWithProfile(
          {
            full_name: form.full_name.trim(),
            email: form.email.trim(),
            password: form.password,
            role: form.role,
            phone: form.phone.trim() || undefined,
            specialization: form.specialization.trim() || undefined,
            department: form.department.trim() || undefined,
          },
          token,
        );
        setSuccessMessage(
          `Created ${form.role} account for ${form.full_name}.`,
        );
      } else {
        await createPatientWithProfile(
          {
            full_name: form.full_name.trim(),
            email: form.email.trim(),
            password: form.password,
            role: "patient",
            phone: form.phone.trim() || undefined,
            date_of_birth: form.date_of_birth || undefined,
            gender: form.gender || undefined,
            address: form.address.trim() || undefined,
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
        department: "",
        date_of_birth: "",
        gender: "",
        address: "",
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
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => updateField("full_name", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Phone
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {accountType === "staff" ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Staff Role
                    </label>
                    <select
                      value={form.role}
                      onChange={(e) => updateField("role", e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="doctor">Doctor</option>
                      <option value="nurse">Nurse</option>
                      <option value="receptionist">Receptionist</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Specialization / Department
                    </label>
                    <input
                      type="text"
                      value={form.specialization}
                      onChange={(e) =>
                        updateField("specialization", e.target.value)
                      }
                      placeholder="Cardiology / Triage / Front Desk"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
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

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Gender
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) => updateField("gender", e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select gender</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Address
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => updateField("address", e.target.value)}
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
