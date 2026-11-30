import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  Receipt,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import AppShell from "../components/layout/appShell.jsx";
import StatusBadge from "../components/ui/statusBadge.jsx";
import {
  appointmentsApi,
  billsApi,
  medicalRecordsApi,
} from "../api/clinicalApi.js";
import { doctorsApi, nursesApi, patientsApi } from "../api/directoryApi.js";
import { useAuth } from "../context/authContext.jsx";

function normalizeList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

const ROLE_CONFIG = {
  admin: {
    shellTitle: "Admin & Clinic Dashboard",
    heading: "Admin Overview",
    subtitle:
      "Clinic-wide operational metrics, staff & patient onboarding, and system oversight.",
  },
  doctor: {
    shellTitle: "Physician Workspace",
    heading: "Doctor Dashboard",
    subtitle:
      "Manage your consultation queue, patient charts, and clinical diagnoses.",
  },
  nurse: {
    shellTitle: "Nursing Station",
    heading: "Nurse Dashboard",
    subtitle:
      "Monitor patient check-ins, triage queues, and nursing care documentation.",
  },
  receptionist: {
    shellTitle: "Front Desk Operations",
    heading: "Receptionist Dashboard",
    subtitle:
      "Register new patients, schedule appointments, and settle clinic bills.",
  },
  patient: {
    shellTitle: "Patient Portal",
    heading: "My Health Dashboard",
    subtitle:
      "View your upcoming appointments, medical records, and billing statements.",
  },
};

export default function DashboardPage() {
  const { user, role, token, hasRole } = useAuth();
  const [data, setData] = useState({
    patients: [],
    doctors: [],
    nurses: [],
    appointments: [],
    records: [],
    bills: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let active = true;

    async function loadDashboardData() {
      setLoading(true);
      const tasks = [];

      if (hasRole(["admin", "doctor", "nurse", "receptionist"])) {
        tasks.push(
          patientsApi
            .list({}, token)
            .then((r) => ["patients", normalizeList(r)])
            .catch(() => ["patients", []]),
        );
      }

      if (hasRole(["admin"])) {
        tasks.push(
          doctorsApi
            .list({}, token)
            .then((r) => ["doctors", normalizeList(r)])
            .catch(() => ["doctors", []]),
          nursesApi
            .list({}, token)
            .then((r) => ["nurses", normalizeList(r)])
            .catch(() => ["nurses", []]),
        );
      }

      tasks.push(
        appointmentsApi
          .list({}, token)
          .then((r) => ["appointments", normalizeList(r)])
          .catch(() => ["appointments", []]),
      );

      if (hasRole(["admin", "doctor", "nurse", "patient"])) {
        tasks.push(
          medicalRecordsApi
            .list({}, token)
            .then((r) => ["records", normalizeList(r)])
            .catch(() => ["records", []]),
        );
      }

      if (hasRole(["admin", "receptionist", "patient"])) {
        tasks.push(
          billsApi
            .list({}, token)
            .then((r) => ["bills", normalizeList(r)])
            .catch(() => ["bills", []]),
        );
      }

      const results = await Promise.all(tasks);
      if (!active) return;

      setData((prev) => {
        const next = { ...prev };
        results.forEach(([key, list]) => {
          next[key] = list;
        });
        return next;
      });
      setLoading(false);
    }

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [token, hasRole]);

  const currentRole = role || "patient";
  const config = ROLE_CONFIG[currentRole] || ROLE_CONFIG.patient;
  const displayName = user?.full_name || user?.name || user?.email || "User";

  const activeAppointments = data.appointments.filter((a) =>
    ["scheduled", "confirmed"].includes(String(a?.status || "").toLowerCase()),
  );
  const completedAppointments = data.appointments.filter(
    (a) => String(a?.status || "").toLowerCase() === "completed",
  );
  const unpaidBills = data.bills.filter(
    (b) => String(b?.status || "").toLowerCase() !== "paid",
  );
  const paidBills = data.bills.filter(
    (b) => String(b?.status || "").toLowerCase() === "paid",
  );

  let kpiCards = [];
  if (currentRole === "doctor") {
    kpiCards = [
      {
        label: "Active Consultations",
        value: activeAppointments.length,
        hint: "Scheduled & confirmed visits",
        icon: Stethoscope,
        to: "/appointments",
      },
      {
        label: "Completed Visits",
        value: completedAppointments.length,
        hint: `${data.appointments.length} total appointments`,
        icon: CheckCircle2,
        to: "/appointments",
      },
      {
        label: "Clinical Records",
        value: data.records.length,
        hint: "Diagnoses & encounter notes",
        icon: FileText,
        to: "/records",
      },
      {
        label: "Patient Charts",
        value: data.patients.length,
        hint: "Registered patients",
        icon: Users,
        to: "/patients",
      },
    ];
  } else if (currentRole === "nurse") {
    kpiCards = [
      {
        label: "Triage & Check-In Queue",
        value: activeAppointments.length,
        hint: "Patients waiting or scheduled",
        icon: Activity,
        to: "/appointments",
      },
      {
        label: "Completed Visits",
        value: completedAppointments.length,
        hint: `${data.appointments.length} total visits`,
        icon: CheckCircle2,
        to: "/appointments",
      },
      {
        label: "Nursing & Clinical Notes",
        value: data.records.length,
        hint: "Patient encounter records",
        icon: ClipboardCheck,
        to: "/records",
      },
      {
        label: "Registered Patients",
        value: data.patients.length,
        hint: "Patient directory",
        icon: Users,
        to: "/patients",
      },
    ];
  } else if (currentRole === "receptionist") {
    kpiCards = [
      {
        label: "Scheduled Check-Ins",
        value: activeAppointments.length,
        hint: `${data.appointments.length} total bookings`,
        icon: Calendar,
        to: "/appointments",
      },
      {
        label: "Unpaid Invoices",
        value: unpaidBills.length,
        hint: "Awaiting payment settlement",
        icon: CreditCard,
        to: "/billing",
      },
      {
        label: "Settled Bills",
        value: paidBills.length,
        hint: `${data.bills.length} total invoices`,
        icon: Receipt,
        to: "/billing",
      },
      {
        label: "Registered Patients",
        value: data.patients.length,
        hint: "Register & update patient info",
        icon: Users,
        to: "/patients",
      },
    ];
  } else if (currentRole === "admin") {
    kpiCards = [
      {
        label: "Total Patients",
        value: data.patients.length,
        icon: Users,
        to: "/patients",
      },
      {
        label: "Active Doctors",
        value: data.doctors.length,
        icon: Stethoscope,
        to: "/doctors",
      },
      {
        label: "Nursing Staff",
        value: data.nurses.length,
        icon: UserCheck,
        to: "/nurses",
      },
      {
        label: "Appointments",
        value: data.appointments.length,
        icon: Calendar,
        to: "/appointments",
      },
      {
        label: "Medical Records",
        value: data.records.length,
        icon: FileText,
        to: "/records",
      },
      {
        label: "Invoices / Bills",
        value: data.bills.length,
        icon: Receipt,
        to: "/billing",
      },
    ];
  } else {
    kpiCards = [
      {
        label: "Upcoming Visits",
        value: activeAppointments.length,
        hint: `${data.appointments.length} total appointments`,
        icon: Calendar,
        to: "/appointments",
      },
      {
        label: "Medical Records",
        value: data.records.length,
        hint: "Diagnoses & clinical notes",
        icon: FileText,
        to: "/records",
      },
      {
        label: "Unpaid Bills",
        value: unpaidBills.length,
        hint: `${data.bills.length} total statements`,
        icon: Receipt,
        to: "/billing",
      },
    ];
  }

  const bannerActions =
    {
      admin: [
        {
          label: "Create Account",
          to: "/create-account",
          icon: UserPlus,
          primary: true,
        },
        {
          label: "Admin Console",
          to: "/admin",
          icon: ShieldCheck,
          primary: false,
        },
      ],
      doctor: [
        {
          label: "Write Clinical Note",
          to: "/records",
          icon: FileText,
          primary: true,
        },
        {
          label: "Consultation Schedule",
          to: "/appointments",
          icon: Calendar,
          primary: false,
        },
      ],
      nurse: [
        {
          label: "Open Triage Queue",
          to: "/appointments",
          icon: Clock,
          primary: true,
        },
        {
          label: "Clinical Records",
          to: "/records",
          icon: ClipboardCheck,
          primary: false,
        },
      ],
      receptionist: [
        {
          label: "Register Patient",
          to: "/patients?register=1",
          icon: UserPlus,
          primary: true,
        },
        {
          label: "Book Appointment",
          to: "/appointments",
          icon: Calendar,
          primary: false,
        },
        {
          label: "Settle Bills",
          to: "/billing",
          icon: Receipt,
          primary: false,
        },
      ],
      patient: [
        {
          label: "My Appointments",
          to: "/appointments",
          icon: Calendar,
          primary: true,
        },
        { label: "My Records", to: "/records", icon: FileText, primary: false },
      ],
    }[currentRole] || [];

  const recentAppointments = data.appointments.slice(0, 5);
  const recentRecords = data.records.slice(0, 5);
  const pendingBillsPreview = unpaidBills.slice(0, 5);

  return (
    <AppShell title={config.shellTitle}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900">
                {currentRole === "admin"
                  ? config.heading
                  : `${config.heading} — ${displayName}`}
              </h1>
              {role && <StatusBadge status={role} />}
            </div>
            <p className="mt-1 text-sm text-slate-600">{config.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {bannerActions.map(({ label, to, icon: Icon, primary }) => (
              <Link
                key={to + label}
                to={to}
                className={
                  primary
                    ? "inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-sky-700"
                    : "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map(({ label, value, hint, icon: Icon, to }) => (
            <Link
              key={label}
              to={to}
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-sky-300"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {loading ? "—" : value}
                </p>
                {hint && (
                  <p className="mt-1 text-[11px] text-slate-400">{hint}</p>
                )}
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition group-hover:bg-sky-600 group-hover:text-white">
                <Icon className="h-5 w-5" />
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {currentRole === "doctor"
                    ? "Upcoming Consultations"
                    : currentRole === "nurse"
                      ? "Patient Triage & Visit Queue"
                      : currentRole === "receptionist"
                        ? "Front-Desk Appointment Schedule"
                        : "Recent Appointments"}
                </h2>
                <p className="text-xs text-slate-500">
                  Latest scheduled and active clinic visits
                </p>
              </div>
              <Link
                to="/appointments"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Loading appointments...
              </p>
            ) : recentAppointments.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No appointments found.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentAppointments.map((appt, idx) => (
                  <li
                    key={appt?.id ?? appt?.appointment_id ?? idx}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800">
                        {appt?.patient_name ||
                          appt?.patient?.full_name ||
                          `Patient #${appt?.patient_id ?? "—"}`}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {appt?.reason || "General visit"} •{" "}
                        {appt?.appointment_date ||
                          appt?.scheduled_at ||
                          "Time TBD"}
                      </p>
                    </div>
                    <StatusBadge status={appt?.status || "scheduled"} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {currentRole === "receptionist" ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Pending & Unpaid Bills
                  </h2>
                  <p className="text-xs text-slate-500">
                    Invoices awaiting front-desk settlement
                  </p>
                </div>
                <Link
                  to="/billing"
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
                >
                  Open billing <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {loading ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Loading invoices...
                </p>
              ) : pendingBillsPreview.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  All invoices are settled.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {pendingBillsPreview.map((bill, idx) => (
                    <li
                      key={bill?.id ?? bill?.bill_id ?? idx}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800">
                          {bill?.patient_name ||
                            `Patient #${bill?.patient_id ?? "—"}`}
                        </p>
                        <p className="text-xs text-slate-500">
                          Amount: $
                          {Number(
                            bill?.total_amount ?? bill?.amount ?? 0,
                          ).toFixed(2)}
                        </p>
                      </div>
                      <StatusBadge status={bill?.status || "unpaid"} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            hasRole(["admin", "doctor", "nurse", "patient"]) && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {currentRole === "doctor"
                        ? "Recent Diagnoses & Chart Updates"
                        : currentRole === "nurse"
                          ? "Recent Clinical Notes"
                          : "Latest Medical Records"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Recent patient encounter entries
                    </p>
                  </div>
                  <Link
                    to="/records"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
                  >
                    View records <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {loading ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Loading records...
                  </p>
                ) : recentRecords.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No clinical records yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {recentRecords.map((rec, idx) => (
                      <li
                        key={rec?.id ?? rec?.record_id ?? idx}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">
                            {rec?.diagnosis ||
                              rec?.title ||
                              "Clinical Encounter"}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {rec?.patient_name ||
                              `Patient #${rec?.patient_id ?? "—"}`}{" "}
                            • {rec?.notes || "No additional notes"}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">
                          {rec?.visit_date || rec?.created_at || ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </AppShell>
  );
}
