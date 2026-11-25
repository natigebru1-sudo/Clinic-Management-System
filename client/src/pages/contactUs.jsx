import { useState } from "react";
import { Link } from "react-router";
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
} from "lucide-react";

export default function ContactUs() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (submitted) setSubmitted(false);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setForm({ full_name: "", email: "", subject: "", message: "" });
  }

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
              to="/about"
              className="font-medium text-slate-600 hover:text-slate-900"
            >
              About Us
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
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
              <h1 className="text-xl font-bold text-slate-900">
                Contact Clinic Desk
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Reach out for appointment inquiries, billing assistance, or
                portal support.
              </p>

              <div className="mt-6 space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>Bole Sub-City, Medical Plaza, Addis Ababa</span>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>+251 11 555 0190</span>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>desk@clinicportal.local</span>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>Mon – Sat: 8:00 AM – 6:00 PM</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-2">
            <h2 className="text-base font-semibold text-slate-900">
              Send a Message
            </h2>

            {submitted && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Your inquiry has been recorded for the front desk team.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => handleChange("full_name", e.target.value)}
                    placeholder="Selamawit Bekele"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="selam@example.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => handleChange("subject", e.target.value)}
                  placeholder="Appointment scheduling or billing question"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => handleChange("message", e.target.value)}
                  placeholder="How can our clinic team assist you?"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <button
                type="submit"
                className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sky-700"
              >
                Submit Inquiry
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
