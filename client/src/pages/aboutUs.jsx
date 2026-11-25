import { Link } from "react-router";
import { Activity, ShieldCheck, Stethoscope, Users } from "lucide-react";

const PILLARS = [
  {
    icon: Stethoscope,
    title: "Coordinated Clinical Care",
    description:
      "Streamlined workflows connecting reception, nursing triage, physicians, and medical records in one place.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access Control",
    description:
      "Granular permissions ensure staff and patients only view and update records authorized for their role.",
  },
  {
    icon: Activity,
    title: "Real-Time Operations",
    description:
      "Instant visibility into appointment queues, clinical notes, and billing status across clinic departments.",
  },
  {
    icon: Users,
    title: "Patient-Centered Records",
    description:
      "Organized visit histories, prescriptions, and itemized invoices built for clarity and continuity.",
  },
];

export default function AboutUs() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 font-semibold text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-white">
              <Stethoscope className="h-5 w-5" />
            </span>
            <span>Clinic Management</span>
          </Link>

          <div className="flex items-center gap-3 text-sm">
            <Link
              to="/contact"
              className="font-medium text-slate-600 hover:text-slate-900"
            >
              Contact Us
            </Link>
            <Link
              to="/login"
              className="rounded-lg bg-sky-600 px-4 py-2 font-medium text-white transition hover:bg-sky-700"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs sm:p-10">
          <span className="inline-block rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
            About Our Clinic Platform
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-slate-900">
            Modern clinical administration designed for speed, accuracy, and
            care continuity.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Our clinic management platform unifies patient scheduling,
            multidisciplinary staff directories, electronic clinical
            documentation, and transparent billing under a single role-secured
            system.
          </p>
        </section>

        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">
                {title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
