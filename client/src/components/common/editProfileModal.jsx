import { useEffect, useState } from "react";
import { UserCog, X } from "lucide-react";

function buildInitialState(profile, fields) {
  const initial = {};
  fields.forEach((field) => {
    const raw = profile?.[field.name];
    initial[field.name] = raw !== undefined && raw !== null ? String(raw) : "";
  });
  return initial;
}

export default function EditProfileModal({
  open,
  title = "Edit Profile",
  subtitle,
  profile,
  fields = [],
  submitting = false,
  error = null,
  onSave,
  onClose,
}) {
  const [formValues, setFormValues] = useState({});
  const [initialValues, setInitialValues] = useState({});

  useEffect(() => {
    if (open && profile) {
      const nextInitial = buildInitialState(profile, fields);
      setFormValues(nextInitial);
      setInitialValues(nextInitial);
    }
  }, [open, profile, fields]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape" && !submitting) {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open || !profile) return null;

  function handleChange(name, value) {
    setFormValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const changedPayload = {};
    fields.forEach((field) => {
      if (field.disabled) return;
      const current = formValues[field.name] ?? "";
      const original = initialValues[field.name] ?? "";

      if (current !== original) {
        changedPayload[field.name] =
          field.type === "number" && current !== "" ? Number(current) : current;
      }
    });

    await onSave?.(profile, changedPayload, formValues);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
      onClick={() => {
        if (!submitting) onClose?.();
      }}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600">
              <UserCog className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="edit-profile-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {fields.map((field) => {
              const inputId = `profile-field-${field.name}`;
              const value = formValues[field.name] ?? "";
              const spanClass = field.fullWidth ? "sm:col-span-2" : "";

              return (
                <div key={field.name} className={spanClass}>
                  <label
                    htmlFor={inputId}
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {field.label}
                  </label>

                  {field.type === "select" ? (
                    <select
                      id={inputId}
                      value={value}
                      disabled={submitting || field.disabled}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      {(field.options || []).map((opt) => {
                        const optValue =
                          typeof opt === "string" ? opt : opt.value;
                        const optLabel =
                          typeof opt === "string" ? opt : opt.label;
                        return (
                          <option key={optValue} value={optValue}>
                            {optLabel}
                          </option>
                        );
                      })}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={inputId}
                      rows={field.rows || 3}
                      value={value}
                      placeholder={field.placeholder || ""}
                      disabled={submitting || field.disabled}
                      required={Boolean(field.required)}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  ) : (
                    <input
                      id={inputId}
                      type={field.type || "text"}
                      value={value}
                      placeholder={field.placeholder || ""}
                      disabled={submitting || field.disabled}
                      required={Boolean(field.required)}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
